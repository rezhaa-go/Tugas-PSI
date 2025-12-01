// Import library Supabase dari CDN (Generative AI Suggestion: Pakai Module Import)
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'

// --- KONFIGURASI SUPABASE ---
// Ganti dengan URL dan Key dari Dashboard Supabase Anda
const SUPABASE_URL = 'https://oomenyspisghdnnohpdt.supabase.co'
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9vbWVueXNwaXNnaGRubm9ocGR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ1ODE1MTksImV4cCI6MjA4MDE1NzUxOX0.wi7NmX2YsyoWdpt9tqk7bGmBTHTMupttbKmBVUMxUaU'

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

// --- ELEMEN DOM ---
const authSection = document.getElementById('authSection')
const appSection = document.getElementById('appSection')
const authForm = document.getElementById('authForm')
const logoutBtn = document.getElementById('logoutBtn')
const taskForm = document.getElementById('taskForm')
const taskList = document.getElementById('taskList')
const authMessage = document.getElementById('authMessage')

// --- STATE MANAGEMENT ---
let currentUser = null

// 1. Cek Status Login Saat Aplikasi Dimuat
window.addEventListener('load', async () => {
    const { data: { session } } = await supabase.auth.getSession()
    handleAuthChange(session)
    
    // Listener jika status auth berubah (login/logout)
    supabase.auth.onAuthStateChange((_event, session) => {
        handleAuthChange(session)
    })
})

function handleAuthChange(session) {
    if (session) {
        currentUser = session.user
        authSection.classList.add('hidden')
        appSection.classList.remove('hidden')
        logoutBtn.classList.remove('hidden')
        fetchTasks() // Load data saat login
    } else {
        currentUser = null
        authSection.classList.remove('hidden')
        appSection.classList.add('hidden')
        logoutBtn.classList.add('hidden')
        taskList.innerHTML = '' // Bersihkan data saat logout
    }
}

// --- FITUR 1: AUTHENTICATION (Login & Register) ---
// AI Suggestion: Pisahkan logika register dan login agar bersih
document.getElementById('registerBtn').addEventListener('click', async () => {
    const email = document.getElementById('email').value
    const password = document.getElementById('password').value
    
    if(!email || !password) return alert("Isi email dan password!")

    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) {
        authMessage.innerText = `Error: ${error.message}`
        authMessage.style.color = 'red'
    } else {
        alert("Pendaftaran berhasil! Silakan login.")
    }
})

authForm.addEventListener('submit', async (e) => {
    e.preventDefault()
    const email = document.getElementById('email').value
    const password = document.getElementById('password').value

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
        authMessage.innerText = "Login gagal: " + error.message
        authMessage.style.color = 'red'
    }
})

logoutBtn.addEventListener('click', async () => {
    await supabase.auth.signOut()
})

// --- FITUR 2: READ DATA (Ambil Tugas) ---
async function fetchTasks() {
    document.getElementById('loading').classList.remove('hidden')
    taskList.innerHTML = ''

    // Query: Ambil semua kolom, urutkan berdasarkan created_at descending (terbaru diatas)
    const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false })

    document.getElementById('loading').classList.add('hidden')

    if (error) {
        console.error('Error fetching tasks:', error)
        return
    }

    // Render ke HTML
    data.forEach(task => renderTaskItem(task))
}

// Helper: Render satu item tugas ke HTML
function renderTaskItem(task) {
    const li = document.createElement('li')
    li.className = `task-item ${task.is_completed ? 'completed' : ''}`
    li.dataset.id = task.id

    li.innerHTML = `
        <div class="task-info">
            <h4>${task.title}</h4>
            <div class="task-meta">
                <span>📚 ${task.subject}</span> | 
                <span>⏳ ${task.deadline || '-'}</span>
            </div>
        </div>
        <div class="actions">
            <button class="btn-check" onclick="toggleTask('${task.id}', ${task.is_completed})">
                ${task.is_completed ? 'Undo' : '✔'}
            </button>
            <button class="btn-delete" onclick="deleteTask('${task.id}')">🗑</button>
        </div>
    `
    taskList.appendChild(li)
}

// --- FITUR 3: CREATE DATA (Tambah Tugas) ---
taskForm.addEventListener('submit', async (e) => {
    e.preventDefault()
    
    const title = document.getElementById('taskTitle').value
    const subject = document.getElementById('taskSubject').value
    const deadline = document.getElementById('taskDeadline').value

    const newTask = {
        user_id: currentUser.id, // Ambil ID user yang sedang login
        title: title,
        subject: subject,
        deadline: deadline,
        is_completed: false
    }

    const { data, error } = await supabase
        .from('tasks')
        .insert([newTask])
        .select() // Agar data yang baru diinput dikembalikan

    if (error) {
        alert('Gagal menambah tugas')
        console.error(error)
    } else {
        renderTaskItem(data[0]) // Tambahkan ke tampilan tanpa reload
        taskForm.reset() // Reset form
    }
})

// --- FITUR 4: UPDATE DATA (Tandai Selesai) ---
// Kita attach fungsi ke window agar bisa dipanggil dari atribut onclick di HTML string
window.toggleTask = async (id, currentStatus) => {
    const { error } = await supabase
        .from('tasks')
        .update({ is_completed: !currentStatus })
        .eq('id', id)

    if (error) {
        alert('Gagal update status')
    } else {
        fetchTasks() // Refresh list (cara mudah)
    }
}

// --- FITUR 5: DELETE DATA (Hapus Tugas) ---
window.deleteTask = async (id) => {
    if(!confirm("Yakin hapus tugas ini?")) return;

    const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id)

    if (error) {
        alert('Gagal menghapus')
    } else {
        // Hapus elemen dari DOM agar terlihat responsif
        const item = document.querySelector(`li[data-id='${id}']`)
        if(item) item.remove()
    }
}