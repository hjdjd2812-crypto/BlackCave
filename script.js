// إعدادات Firebase الخاصة بك
const firebaseConfig = {
  apiKey: "AIzaSyBQhkhhbtOzFcCwrwy_Zs1q9lVWBll4Jg0",
  authDomain: "tesst-eb217.firebaseapp.com",
  projectId: "tesst-eb217",
  storageBucket: "tesst-eb217.firebasestorage.app",
  messagingSenderId: "687907952608",
  appId: "1:687907952608:web:7f313d737f5a367cb5bd85"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// تفعيل ميزة العمل بدون إنترنت (مهم جداً للجوال)
db.settings({ persistence: true });

let members = [];
let currentEditIndex = null;

// جلب البيانات مع التحديث التلقائي
function loadData() {
    // جلب المشتركين
    db.collection("members").orderBy("createdAt", "desc").onSnapshot((snapshot) => {
        members = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderUI();
    });

    // جلب سجل السحوبات (آخر 15 عملية)
    db.collection("withdrawLogs").orderBy("timestamp", "desc").limit(15).onSnapshot((snapshot) => {
        const logs = snapshot.docs.map(doc => doc.data());
        renderLogs(logs);
    });
}

// إضافة مشترك جديد
async function addMember() {
    const name = document.getElementById('name').value;
    const price = document.getElementById('price').value;
    if (!name || !price) return alert("يرجى إدخال الاسم والسعر");

    const end = new Date();
    end.setMonth(end.getMonth() + 1);

    await db.collection("members").add({
        name,
        phone: document.getElementById('phone').value || "بدون هاتف",
        price: parseFloat(price),
        endDate: end.toISOString(),
        isFrozen: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    document.getElementById('name').value = '';
    document.getElementById('price').value = '';
    document.getElementById('phone').value = '';
}

// تسجيل سحب في السجل (بدون الخصم من الربح الكلي)
async function handleWithdraw(person) {
    const inputId = person === 'منتظر' ? 'withdrawMontather' : 'withdrawAlaa';
    const amount = document.getElementById(inputId).value;
    if (!amount || amount <= 0) return alert("أدخل مبلغ صحيح");

    await db.collection("withdrawLogs").add({
        person: person,
        amount: amount,
        date: new Date().toLocaleString('ar-EG'),
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    });

    document.getElementById(inputId).value = '';
    alert(`تم تسجيل سحب ${amount} لـ ${person}`);
}

// حذف مشترك
async function deleteMember(id) {
    if (confirm("هل أنت متأكد من حذف هذا المشترك نهائياً؟")) {
        await db.collection("members").doc(id).delete();
    }
}

// عرض البيانات في الواجهة
function renderUI() {
    const container = document.getElementById('memberCards');
    container.innerHTML = '';
    let activeCount = 0;

    members.forEach((m, index) => {
        const now = new Date();
        const end = new Date(m.endDate);
        const diff = Math.ceil((end - now) / (1000 * 60 * 60 * 24));

        let statusClass = m.isFrozen ? 'frozen' : (diff <= 0 ? 'expired' : (diff <= 5 ? 'warning' : 'active'));
        if (!m.isFrozen && diff > 0) activeCount++;

        container.innerHTML += `
            <div class="member-card">
                <div class="card-info">
                    <h4>${m.name}</h4>
                    <p>ينتهي: ${end.toLocaleDateString('ar-EG')}</p>
                    <span class="status-badge ${statusClass}">${m.isFrozen ? 'مجمد' : (diff <= 0 ? 'منتهي' : 'نشط')}</span>
                </div>
                <div class="card-actions">
                    <button onclick="renew(${index})" title="تجديد">🔄</button>
                    <button onclick="openEdit(${index})" title="تعديل">✏️</button>
                    <button onclick="deleteMember('${m.id}')" title="حذف" style="color:var(--danger)">🗑️</button>
                </div>
            </div>
        `;
    });

    document.getElementById('totalCount').innerText = members.length;
    document.getElementById('activeCount').innerText = activeCount;
}

function renderLogs(logs) {
    const logContainer = document.getElementById('withdrawLogs');
    logContainer.innerHTML = logs.map(l => `
        <div class="log-item">
            <span><b>${l.person}</b> سحب <b>${l.amount}</b></span>
            <small>${l.date}</small>
        </div>
    `).join('');
}

// تعديل (الاسم والتاريخ)
function openEdit(index) {
    currentEditIndex = index;
    const m = members[index];
    document.getElementById('editNameInput').value = m.name;
    document.getElementById('editDateInput').value = m.endDate.split('T')[0];
    document.getElementById('editModal').style.display = 'block';
}

async function saveEdit() {
    const id = members[currentEditIndex].id;
    const newDate = new Date(document.getElementById('editDateInput').value);
    await db.collection("members").doc(id).update({
        name: document.getElementById('editNameInput').value,
        endDate: newDate.toISOString()
    });
    closeModal();
}

async function renew(index) {
    const d = new Date(); d.setMonth(d.getMonth() + 1);
    await db.collection("members").doc(members[index].id).update({
        endDate: d.toISOString(), isFrozen: false
    });
}

function openFinanceModal() { document.getElementById('financeModal').style.display = 'block'; }
function closeFinanceModal() { document.getElementById('financeModal').style.display = 'none'; }
function closeModal() { document.getElementById('editModal').style.display = 'none'; }

loadData();
