
// ==========================================
// HEALTHTRACK - PATIENT HEALTH RECORDS ANALYZER
// ==========================================

const USERS_KEY = "healthtrack_users_v1";
const SESSION_KEY = "healthtrack_session_v1";
const PATIENTS_KEY = "healthtrack_patients_v1";

let patients = JSON.parse(localStorage.getItem(PATIENTS_KEY) || "[]");
let users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
let currentUser = localStorage.getItem(SESSION_KEY);

let charts = {};

// Save records
function savePatients() {
    localStorage.setItem(PATIENTS_KEY, JSON.stringify(patients));
}

// Save users
function saveUsers() {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Safe HTML display
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ==========================================
// AUTHENTICATION
// ==========================================

function showAuth(type) {
    const login = type === "login";

    document.getElementById("loginForm").classList.toggle("hidden", !login);
    document.getElementById("registerForm").classList.toggle("hidden", login);
    document.getElementById("loginTab").classList.toggle("active", login);
    document.getElementById("registerTab").classList.toggle("active", !login);
    document.getElementById("authMessage").textContent = "";
}

document.getElementById("registerForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim().toLowerCase();
    const password = document.getElementById("registerPassword").value;

    const message = document.getElementById("authMessage");

    if (users.some(user => user.email === email)) {
        message.textContent = "An account with this email already exists.";
        message.className = "message error";
        return;
    }

    users.push({ name, email, password });
    saveUsers();

    message.textContent = "Registration successful! Please login.";
    message.className = "message";

    document.getElementById("registerForm").reset();
    showAuth("login");
});

document.getElementById("loginForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    const user = users.find(u => u.email === email && u.password === password);

    const message = document.getElementById("authMessage");

    if (!user) {
        message.textContent = "Invalid email or password. Please try again.";
        message.className = "message error";
        return;
    }

    currentUser = user.email;
    localStorage.setItem(SESSION_KEY, currentUser);

    openApplication();
});

function openApplication() {
    const user = users.find(u => u.email === currentUser);

    if (!user) {
        logout();
        return;
    }

    document.getElementById("authScreen").classList.add("hidden");
    document.getElementById("appScreen").classList.remove("hidden");

    document.getElementById("sidebarUser").textContent = user.name;
    document.getElementById("topUser").textContent = user.name;
    document.getElementById("userAvatar").textContent = user.name.charAt(0).toUpperCase();

    navigate("dashboard");
}

function logout() {
    localStorage.removeItem(SESSION_KEY);
    currentUser = null;

    document.getElementById("appScreen").classList.add("hidden");
    document.getElementById("authScreen").classList.remove("hidden");
    document.getElementById("loginForm").reset();
    showAuth("login");
}

// ==========================================
// NAVIGATION
// ==========================================

const pageTitles = {
    dashboard: "Dashboard",
    addPatient: "Add Patient",
    patients: "Patient Records",
    analysis: "Health Analysis",
    analytics: "Analytics",
    reports: "Reports"
};

function navigate(page) {
    if (!pageTitles[page]) return;

    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(page).classList.remove("hidden");

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    document.getElementById("pageTitle").textContent = pageTitles[page];

    if (page === "dashboard") {
        renderDashboard();
    }

    if (page === "patients") {
        renderPatients();
    }

    if (page === "analysis") {
        populateAnalysisPatients();
    }

    if (page === "analytics") {
        renderAnalytics();
    }

    if (page === "reports") {
        renderReports();
    }

    window.scrollTo(0, 0);
}

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        navigate(button.dataset.page);
    });
});

// ==========================================
// HEALTH CALCULATIONS
// ==========================================

function calculateBMI(height, weight) {
    const heightInMeters = Number(height) / 100;
    return Number(weight) / (heightInMeters * heightInMeters);
}

function bmiCategory(bmi) {
    if (bmi < 18.5) return "Underweight";
    if (bmi < 25) return "Normal";
    if (bmi < 30) return "Overweight";
    return "Obesity";
}

// Simplified blood pressure screening categories.
// Clinical assessment may differ by guideline and individual.
function bpCategory(systolic, diastolic) {
    if (systolic >= 180 || diastolic >= 120) {
        return "Very high";
    }

    if (systolic >= 140 || diastolic >= 90) {
        return "High";
    }

    if (systolic >= 130 || diastolic >= 80) {
        return "Elevated range";
    }

    if (systolic >= 120 && diastolic < 80) {
        return "Elevated";
    }

    if (systolic < 90 || diastolic < 60) {
        return "Low";
    }

    return "Normal range";
}

// Glucose interpretation depends on the type of test.
// These are reference-based educational categories only.
function glucoseCategory(value, type) {
    if (type === "Fasting") {
        if (value < 70) return "Below reference";
        if (value < 100) return "Normal reference";
        if (value < 126) return "Elevated reference";
        return "High reference";
    }

    if (type === "After meal") {
        if (value < 140) return "Below 140";
        if (value < 200) return "Elevated";
        return "High reference";
    }

    if (type === "Random") {
        if (value < 70) return "Below reference";
        if (value < 200) return "Recorded below 200";
        return "High reading";
    }

    return "Not classified";
}

// ==========================================
// PATIENT FORM
// ==========================================

document.getElementById("patientForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const id = document.getElementById("editId").value;

    const name = document.getElementById("patientName").value.trim();
    const age = Number(document.getElementById("patientAge").value);
    const gender = document.getElementById("patientGender").value;
    const phone = document.getElementById("patientPhone").value.trim();

    const height = Number(document.getElementById("patientHeight").value);
    const weight = Number(document.getElementById("patientWeight").value);

    const systolic = Number(document.getElementById("patientSystolic").value);
    const diastolic = Number(document.getElementById("patientDiastolic").value);
    const glucose = Number(document.getElementById("patientGlucose").value);
    const glucoseType = document.getElementById("patientGlucoseType").value;
    const notes = document.getElementById("patientNotes").value.trim();

    if (!name || !gender || !glucoseType ||
        age < 1 || age > 120 ||
        height < 30 || height > 250 ||
        weight <= 0 || weight > 500 ||
        systolic < 50 || systolic > 300 ||
        diastolic < 30 || diastolic > 200 ||
        glucose <= 0 || glucose > 1000) {

        showPatientMessage("Please enter valid patient details.", true);
        return;
    }

    if (systolic <= diastolic) {
        showPatientMessage("Systolic pressure must be greater than diastolic pressure.", true);
        return;
    }

    const patient = {
        id: id || "HT" + Date.now().toString().slice(-8),
        name,
        age,
        gender,
        phone,
        height,
        weight,
        systolic,
        diastolic,
        glucose,
        glucoseType,
        notes,
        updatedAt: new Date().toISOString()
    };

    if (id) {
        const index = patients.findIndex(p => p.id === id);

        if (index !== -1) {
            patients[index] = patient;
        }
    } else {
        patients.push(patient);
    }

    savePatients();

    showPatientMessage(
        id ? "Patient record updated successfully!" : "Patient record saved successfully!",
        false
    );

    resetPatientForm();
    renderDashboard();
    renderPatients();
});

function showPatientMessage(message, error) {
    const element = document.getElementById("patientMessage");
    element.textContent = message;
    element.className = error ? "message error" : "message";
}

function resetPatientForm() {
    document.getElementById("patientForm").reset();
    document.getElementById("editId").value = "";
    document.getElementById("patientFormTitle").textContent = "Add New Patient";
    document.getElementById("savePatientBtn").textContent = "Save Patient Record";
}

// ==========================================
// PATIENT RECORDS
// ==========================================

function renderPatients() {
    const table = document.getElementById("patientTable");

    const search = document.getElementById("searchPatient").value.toLowerCase();
    const gender = document.getElementById("filterGender").value;

    const filtered = patients.filter(p => {
        const matchesSearch =
            p.name.toLowerCase().includes(search) ||
            p.id.toLowerCase().includes(search);

        const matchesGender = !gender || p.gender === gender;

        return matchesSearch && matchesGender;
    });

    if (filtered.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" class="empty-row">
                    No patient records found. Add a patient to get started.
                </td>
            </tr>`;
    } else {
        table.innerHTML = filtered.map(p => {
            const bmi = calculateBMI(p.height, p.weight);

            return `
            <tr>
                <td>${escapeHTML(p.id)}</td>
                <td><strong>${escapeHTML(p.name)}</strong></td>
                <td>${p.age}</td>
                <td>${escapeHTML(p.gender)}</td>
                <td>${bmi.toFixed(1)}</td>
                <td>${p.systolic}/${p.diastolic}</td>
                <td>
                    <button class="action-btn edit-btn"
                        onclick="editPatient('${p.id}')">Edit</button>
                    <button class="action-btn delete-btn"
                        onclick="deletePatient('${p.id}')">Delete</button>
                </td>
            </tr>`;
        }).join("");
    }

    document.getElementById("recordCount").textContent =
        `Showing ${filtered.length} of ${patients.length} patient records.`;
}

document.getElementById("searchPatient").addEventListener("input", renderPatients);
document.getElementById("filterGender").addEventListener("change", renderPatients);

function editPatient(id) {
    const p = patients.find(patient => patient.id === id);
    if (!p) return;

    navigate("addPatient");

    document.getElementById("editId").value = p.id;
    document.getElementById("patientName").value = p.name;
    document.getElementById("patientAge").value = p.age;
    document.getElementById("patientGender").value = p.gender;
    document.getElementById("patientPhone").value = p.phone;
    document.getElementById("patientHeight").value = p.height;
    document.getElementById("patientWeight").value = p.weight;
    document.getElementById("patientSystolic").value = p.systolic;
    document.getElementById("patientDiastolic").value = p.diastolic;
    document.getElementById("patientGlucose").value = p.glucose;
    document.getElementById("patientGlucoseType").value = p.glucoseType;
    document.getElementById("patientNotes").value = p.notes;

    document.getElementById("patientFormTitle").textContent = "Edit Patient Record";
    document.getElementById("savePatientBtn").textContent = "Update Patient Record";

    window.scrollTo(0, 0);
}

function deletePatient(id) {
    const p = patients.find(patient => patient.id === id);
    if (!p) return;

    if (!confirm("Are you sure you want to delete " + p.name + "'s record?")) {
        return;
    }

    patients = patients.filter(patient => patient.id !== id);
    savePatients();

    renderPatients();
    renderDashboard();
    renderReports();

    document.getElementById("analysisResult").classList.add("hidden");
    populateAnalysisPatients();
}

// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard() {
    const total = patients.length;

    let normal = 0;
    let attention = 0;
    let bmiTotal = 0;

    patients.forEach(p => {
        const bmi = calculateBMI(p.height, p.weight);
        const bp = bpCategory(p.systolic, p.diastolic);

        bmiTotal += bmi;

        if (bmi >= 18.5 && bmi < 25) {
            normal++;
        }

        if (
            bmi < 18.5 || bmi >= 25 ||
            bp !== "Normal range" && bp !== "Elevated"
        ) {
            attention++;
        }
    });

    document.getElementById("totalPatients").textContent = total;
    document.getElementById("normalPatients").textContent = normal;
    document.getElementById("attentionPatients").textContent = attention;

    document.getElementById("averageBMI").textContent =
        total ? (bmiTotal / total).toFixed(1) : "0";

    const recent = [...patients].reverse().slice(0, 5);
    const table = document.getElementById("recentTable");

    table.innerHTML = recent.length ? recent.map(p => `
        <tr>
            <td>${escapeHTML(p.id)}</td>
            <td><strong>${escapeHTML(p.name)}</strong></td>
            <td>${p.age}</td>
            <td>${calculateBMI(p.height, p.weight).toFixed(1)}</td>
            <td>${p.systolic}/${p.diastolic}</td>
        </tr>
    `).join("") : `
        <tr><td colspan="5" class="empty-row">
            No patient records available yet.
        </td></tr>`;

    drawChart("overviewChart", "doughnut",
        ["Normal BMI", "Other BMI categories"],
        [
            normal,
            total - normal
        ]
    );
}

// ==========================================
// HEALTH ANALYSIS
// ==========================================

function populateAnalysisPatients() {
    const select = document.getElementById("analysisPatient");
    const previous = select.value;

    select.innerHTML = '<option value="">Choose a patient</option>';

    patients.forEach(p => {
        const option = document.createElement("option");
        option.value = p.id;
        option.textContent = p.name + " (" + p.id + ")";
        select.appendChild(option);
    });

    if (patients.some(p => p.id === previous)) {
        select.value = previous;
    }
}

document.getElementById("analysisPatient").addEventListener("change", function() {
    const patient = patients.find(p => p.id === this.value);
    const result = document.getElementById("analysisResult");

    if (!patient) {
        result.classList.add("hidden");
        return;
    }

    result.classList.remove("hidden");

    const bmi = calculateBMI(patient.height, patient.weight);
    const bmiStatus = bmiCategory(bmi);
    const bpStatus = bpCategory(patient.systolic, patient.diastolic);
    const glucoseStatus = glucoseCategory(patient.glucose, patient.glucoseType);

    document.getElementById("analysisName").textContent = patient.name;
    document.getElementById("analysisDetails").textContent =
        `Patient ID: ${patient.id} | Age: ${patient.age} | Gender: ${patient.gender}`;

    document.getElementById("analysisBMI").textContent = bmi.toFixed(1);
    document.getElementById("bmiStatus").textContent = bmiStatus;

    document.getElementById("analysisBP").textContent =
        patient.systolic + "/" + patient.diastolic;
    document.getElementById("bpStatus").textContent = bpStatus;

    document.getElementById("analysisGlucose").textContent =
        patient.glucose + " mg/dL";
    document.getElementById("glucoseStatus").textContent =
        glucoseStatus + " (" + patient.glucoseType + ")";

    const summary = [
        `BMI: ${bmi.toFixed(1)} — ${bmiStatus}. BMI is a screening measure and should be interpreted in context.`,
        `Blood pressure: ${patient.systolic}/${patient.diastolic} mmHg — ${bpStatus}. A single reading does not establish a diagnosis.`,
        `Blood glucose: ${patient.glucose} mg/dL — ${glucoseStatus}. Interpretation depends on test conditions and clinical context.`
    ];

    document.getElementById("analysisSummary").innerHTML =
        summary.map(item => `<div class="summary-item">${escapeHTML(item)}</div>`).join("");
});

// ==========================================
// CHARTS
// ==========================================

function drawChart(id, type, labels, values) {
    const canvas = document.getElementById(id);
    if (!canvas || typeof Chart === "undefined") return;

    if (charts[id]) {
        charts[id].destroy();
    }

    const colors = [
        "#159c9a",
        "#4b79c9",
        "#e99a3b",
        "#8565c7",
        "#df6d6d"
    ];

    charts[id] = new Chart(canvas, {
        type: type,
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderColor: "#ffffff",
                borderWidth: 2,
                borderRadius: type === "bar" ? 5 : 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        usePointStyle: true,
                        padding: 18,
                        font: { size: 11 }
                    }
                }
            },
            scales: type === "bar" ? {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 }
                }
            } : {}
        }
    });
}

function renderAnalytics() {
    const total = patients.length;

    const count = category => patients.filter(category).length;

    const bmiCounts = [
        count(p => calculateBMI(p.height, p.weight) < 18.5),
        count(p => calculateBMI(p.height, p.weight) >= 18.5 &&
            calculateBMI(p.height, p.weight) < 25),
        count(p => calculateBMI(p.height, p.weight) >= 25 &&
            calculateBMI(p.height, p.weight) < 30),
        count(p => calculateBMI(p.height, p.weight) >= 30)
    ];

    const bpLabels = ["Low", "Normal range", "Elevated", "Elevated range", "High", "Very high"];
    const bpCounts = bpLabels.map(label =>
        count(p => bpCategory(p.systolic, p.diastolic) === label)
    );

    const glucoseLabels = [
        "Below reference",
        "Normal reference",
        "Elevated reference",
        "Below 140",
        "Elevated",
        "High reference",
        "Recorded below 200",
        "High reading"
    ];

    const glucoseCounts = glucoseLabels.map(label =>
        count(p => glucoseCategory(p.glucose, p.glucoseType) === label)
    );

    document.getElementById("maleCount").textContent =
        count(p => p.gender === "Male");

    document.getElementById("femaleCount").textContent =
        count(p => p.gender === "Female");

    document.getElementById("averageWeight").textContent =
        total ? (patients.reduce((sum, p) => sum + p.weight, 0) / total).toFixed(1) + " kg" : "0";

    document.getElementById("averageAge").textContent =
        total ? (patients.reduce((sum, p) => sum + p.age, 0) / total).toFixed(0) : "0";

    drawChart("bmiChart", "bar",
        ["Underweight", "Normal", "Overweight", "Obesity"],
        bmiCounts
    );

    drawChart("genderChart", "pie",
        ["Male", "Female", "Other"],
        [
            count(p => p.gender === "Male"),
            count(p => p.gender === "Female"),
            count(p => p.gender === "Other")
        ]
    );

    drawChart("bpChart", "bar", bpLabels, bpCounts);
    drawChart("glucoseChart", "bar", glucoseLabels, glucoseCounts);
}

// ==========================================
// REPORTS
// ==========================================

function renderReports() {
    const total = patients.length;

    const average = total
        ? patients.reduce((sum, p) => sum + p.age, 0) / total
        : 0;

    const normalBMI = patients.filter(p => {
        const bmi = calculateBMI(p.height, p.weight);
        return bmi >= 18.5 && bmi < 25;
    }).length;

    document.getElementById("reportSummary").innerHTML = `
        <div class="report-box">
            <small>Total Patients</small>
            <h2>${total}</h2>
        </div>
        <div class="report-box">
            <small>Average Age</small>
            <h2>${average.toFixed(1)}</h2>
        </div>
        <div class="report-box">
            <small>Normal BMI Records</small>
            <h2>${normalBMI}</h2>
        </div>`;

    const table = document.getElementById("reportTable");

    table.innerHTML = total ? patients.map(p => {
        const bmi = calculateBMI(p.height, p.weight);

        return `
        <tr>
            <td>${escapeHTML(p.id)}</td>
            <td>${escapeHTML(p.name)}</td>
            <td>${p.age}</td>
            <td>${bmi.toFixed(1)}</td>
            <td>${bmiCategory(bmi)}</td>
            <td>${p.systolic}/${p.diastolic}</td>
            <td>${p.glucose} (${escapeHTML(p.glucoseType)})</td>
        </tr>`;
    }).join("") : `
        <tr>
            <td colspan="7" class="empty-row">
                No patient records available for reporting.
            </td>
        </tr>`;
}

// ==========================================
// APPLICATION STARTUP
// ==========================================

window.addEventListener("DOMContentLoaded", function() {
    if (currentUser && users.some(u => u.email === currentUser)) {
        openApplication();
    } else {
        logout();
    }
});
