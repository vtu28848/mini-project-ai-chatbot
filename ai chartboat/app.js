// AI-Powered Medical Chatbot for Heart Disease Prediction App
// Handles routing, auth, AI prediction simulation, Canvas Heatmap, Chatbot logic, and PDF printing.

document.addEventListener('DOMContentLoaded', () => {
  // --- INITIALIZE APPLICATION STATE ---
  const state = {
    currentUser: null, // guest, patient, doctor
    selectedModel: 'vit',
    selectedChatbot: 'medalpaca',
    currentScanImage: null,
    currentScanType: null, // ecg, xray, mri
    currentScanName: '',
    isScanning: false,
    scanResults: null,
    chatHistory: [],
    patientQueue: [], // For Doctor view
    patientHistory: [] // For Patient view
  };

  // Pre-configured Test Accounts
  const ACCOUNTS = {
    patient: { email: 'patient@heartnest.ai', name: 'Sarah Jenkins', role: 'patient', age: 45, gender: 'Female', patientId: 'PT-88392' },
    doctor: { email: 'doctor@heartnest.ai', name: 'Dr. Elizabeth Vance', role: 'doctor', clinic: 'Metropolitan Heart Institute', doctorId: 'DR-10928' }
  };

  // Default Database (Simulated in LocalStorage)
  const initializeDatabase = () => {
    let db = localStorage.getItem('heart_nest_database');
    if (!db) {
      const defaultRecords = [
        {
          id: 'REC-001',
          patientName: 'Sarah Jenkins',
          patientId: 'PT-88392',
          age: 45,
          gender: 'Female',
          scanType: 'ECG',
          imagePath: 'assets/sample_ecg.png',
          modelUsed: 'Vision Transformer (ViT)',
          chatbotUsed: 'MedAlpaca',
          riskScore: 78,
          diagnosis: 'Heart Disease Detected',
          anomalies: ['Arrhythmia (ST-Elevation)', 'Irregular R-R Intervals'],
          date: '2026-06-12',
          status: 'pending',
          chatbotTranscript: [
            { sender: 'bot', text: 'I see your ECG indicates potential Arrhythmia (risk 78%). How can I help you understand this?' },
            { sender: 'patient', text: 'What precautions should I take?' },
            { sender: 'bot', text: 'For Arrhythmia and ST-Elevation risk, please: 1. Avoid high-stress activities. 2. Limit stimulants (caffeine, nicotine). 3. Keep a log of any chest tightness. Seek emergency care if you feel chest pain.' }
          ],
          doctorNotes: '',
          doctorApproved: null,
          doctorName: ''
        },
        {
          id: 'REC-002',
          patientName: 'Marcus Vance',
          patientId: 'PT-54129',
          age: 62,
          gender: 'Male',
          scanType: 'Chest X-ray',
          imagePath: 'assets/sample_xray.png',
          modelUsed: 'ResNet-50',
          chatbotUsed: 'BioGPT',
          riskScore: 64,
          diagnosis: 'Heart Disease Detected',
          anomalies: ['Cardiomegaly (Enlarged Heart)', 'Pulmonary Congestion'],
          date: '2026-06-10',
          status: 'verified',
          chatbotTranscript: [
            { sender: 'bot', text: 'Your chest X-ray suggests Cardiomegaly with a risk score of 64%.' }
          ],
          doctorNotes: 'Confirmed cardiomegaly. Cardiac-to-thoracic ratio exceeds 0.55. Patient advised to reduce sodium intake. Prescribed Carvedilol 6.25mg twice daily. Follow-up clinic visit scheduled in 2 weeks.',
          doctorApproved: true,
          doctorName: 'Dr. Elizabeth Vance'
        },
        {
          id: 'REC-003',
          patientName: 'Jane Smith',
          patientId: 'PT-99382',
          age: 34,
          gender: 'Female',
          scanType: 'Cardiac MRI',
          imagePath: 'assets/sample_mri.png',
          modelUsed: 'DenseNet121',
          chatbotUsed: 'MedAlpaca',
          riskScore: 12,
          diagnosis: 'Normal Cardio Profile',
          anomalies: ['None - Normal Sinus Rhythm'],
          date: '2026-06-11',
          status: 'verified',
          chatbotTranscript: [],
          doctorNotes: 'Anatomically normal left ventricular wall thickness and ejection fraction (62%). No clinical intervention required.',
          doctorApproved: true,
          doctorName: 'Dr. Elizabeth Vance'
        }
      ];
      localStorage.setItem('heart_nest_database', JSON.stringify(defaultRecords));
      db = JSON.stringify(defaultRecords);
    }
    return JSON.parse(db);
  };

  let database = initializeDatabase();

  const syncDatabase = () => {
    localStorage.setItem('heart_nest_database', JSON.stringify(database));
  };

  // --- DOM ELEMENTS ---
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('.app-section');
  const loginBtn = document.getElementById('login-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const userBadge = document.getElementById('user-badge');
  const badgeRole = document.getElementById('badge-role');
  const badgeName = document.getElementById('badge-name');
  const badgeDot = document.getElementById('badge-dot');

  // Modal Auth Elements
  const modalOverlay = document.getElementById('modal-overlay');
  const closeModal = document.getElementById('close-modal');
  const authTabs = document.querySelectorAll('.auth-tab');
  const emailInput = document.getElementById('email-input');
  const passwordInput = document.getElementById('password-input');
  const loginSubmitBtn = document.getElementById('login-submit-btn');
  const quickFillPatient = document.getElementById('quick-fill-patient');
  const quickFillDoctor = document.getElementById('quick-fill-doctor');

  // Config selectors on Patient Dashboard
  const patientModelSelect = document.getElementById('patient-model-select');
  const patientChatbotSelect = document.getElementById('patient-chatbot-select');

  // Patient Dashboard Elements
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const sampleChips = document.querySelectorAll('.sample-chip');
  const scannerDisplay = document.getElementById('scanner-display');
  const scannerPlaceholder = document.getElementById('scanner-placeholder');
  const scannerImgContainer = document.getElementById('scanner-image-container');
  const scannerImage = document.getElementById('scanner-image');
  const scanLine = document.getElementById('scan-line');
  const heatmapCanvas = document.getElementById('heatmap-canvas');
  const scanActionBtn = document.getElementById('scan-action-btn');
  const heatmapToggle = document.getElementById('heatmap-toggle');
  
  const progressBarWrapper = document.getElementById('progress-bar-wrapper');
  const progressFill = document.getElementById('progress-fill');
  const progressText = document.getElementById('progress-text');
  
  const logFeed = document.getElementById('log-feed');
  const resultsCard = document.getElementById('results-card');
  const diagnosisBadge = document.getElementById('diagnosis-badge');
  const probabilityVal = document.getElementById('probability-val');
  const anomaliesTags = document.getElementById('anomalies-tags');

  // Chatbot Elements
  const chatMessages = document.getElementById('chat-messages');
  const chatSuggestions = document.getElementById('chat-suggestions');
  const chatInput = document.getElementById('chat-input');
  const chatSendBtn = document.getElementById('chat-send-btn');
  const chatModelLabel = document.getElementById('chat-model-label');

  // History Table Elements
  const historyTableBody = document.querySelector('#history-table tbody');

  // Doctor Dashboard Elements
  const queueList = document.getElementById('queue-list');
  const workareaEmpty = document.getElementById('workarea-empty');
  const doctorWorkspacePanel = document.getElementById('doctor-workspace-panel');
  const evalPatientName = document.getElementById('eval-patient-name');
  const evalPatientMeta = document.getElementById('eval-patient-meta');
  const evalScanType = document.getElementById('eval-scan-type');
  const evalModel = document.getElementById('eval-model');
  const evalImg = document.getElementById('eval-img');
  const evalDiagVal = document.getElementById('eval-diag-val');
  const evalRiskVal = document.getElementById('eval-risk-val');
  const evalAnomalies = document.getElementById('eval-anomalies');
  const evalChatHistory = document.getElementById('eval-chat-history');
  
  const docDecisionToggle = document.getElementById('doc-decision-toggle');
  const clinicalNotes = document.getElementById('clinical-notes');
  const docSignature = document.getElementById('doc-signature');
  const docSubmitBtn = document.getElementById('doc-submit-btn');

  // Print Report container
  const printReportContainer = document.getElementById('print-report-container');

  // --- ROUTING & VIEW CONTROLLER ---
  const navigateTo = (sectionId) => {
    // Check permissions
    if (sectionId === 'patient' && (!state.currentUser || state.currentUser.role !== 'patient')) {
      showLoginModal('patient');
      return;
    }
    if (sectionId === 'doctor' && (!state.currentUser || state.currentUser.role !== 'doctor')) {
      showLoginModal('doctor');
      return;
    }

    // Toggle nav active state
    navLinks.forEach(link => {
      if (link.getAttribute('data-section') === sectionId) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // Toggle active section
    sections.forEach(section => {
      if (section.id === `${sectionId}-section`) {
        section.classList.add('active');
      } else {
        section.classList.remove('active');
      }
    });

    // Load section data
    if (sectionId === 'patient') {
      renderPatientHistory();
    } else if (sectionId === 'doctor') {
      renderDoctorQueue();
    }
  };

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const sectionId = link.getAttribute('data-section');
      navigateTo(sectionId);
    });
  });

  // --- AUTHENTICATION FLOW ---
  const updateAuthUI = () => {
    if (state.currentUser) {
      loginBtn.style.display = 'none';
      logoutBtn.style.display = 'flex';
      userBadge.style.display = 'flex';
      badgeName.textContent = state.currentUser.name;
      badgeRole.textContent = state.currentUser.role.toUpperCase();
      badgeDot.className = `role-dot ${state.currentUser.role}`;
    } else {
      loginBtn.style.display = 'flex';
      logoutBtn.style.display = 'none';
      userBadge.style.display = 'none';
    }
  };

  const showLoginModal = (targetRole = 'patient') => {
    modalOverlay.classList.add('active');
    // Select active tab
    authTabs.forEach(tab => {
      if (tab.getAttribute('data-role') === targetRole) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });
    // Set email input to default
    emailInput.value = ACCOUNTS[targetRole].email;
    passwordInput.value = 'password123';
  };

  const hideLoginModal = () => {
    modalOverlay.classList.remove('active');
  };

  loginBtn.addEventListener('click', () => showLoginModal('patient'));
  closeModal.addEventListener('click', hideLoginModal);
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) hideLoginModal();
  });

  // Tab switching in modal
  authTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      authTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const role = tab.getAttribute('data-role');
      emailInput.value = ACCOUNTS[role].email;
    });
  });

  // Quick fill handlers
  quickFillPatient.addEventListener('click', () => {
    emailInput.value = ACCOUNTS.patient.email;
    passwordInput.value = 'password123';
    authTabs.forEach(t => t.classList.remove('active'));
    document.querySelector('.auth-tab[data-role="patient"]').classList.add('active');
  });

  quickFillDoctor.addEventListener('click', () => {
    emailInput.value = ACCOUNTS.doctor.email;
    passwordInput.value = 'password123';
    authTabs.forEach(t => t.classList.remove('active'));
    document.querySelector('.auth-tab[data-role="doctor"]').classList.add('active');
  });

  // Submit Login
  loginSubmitBtn.addEventListener('click', (e) => {
    e.preventDefault();
    const email = emailInput.value.trim().toLowerCase();
    
    let loggedUser = null;
    if (email === ACCOUNTS.patient.email) {
      loggedUser = ACCOUNTS.patient;
    } else if (email === ACCOUNTS.doctor.email) {
      loggedUser = ACCOUNTS.doctor;
    } else {
      // Fallback patient account
      loggedUser = { email: email, name: email.split('@')[0], role: 'patient', age: 38, gender: 'Male', patientId: 'PT-' + Math.floor(10000 + Math.random() * 90000) };
    }

    state.currentUser = loggedUser;
    updateAuthUI();
    hideLoginModal();
    
    // Redirect
    if (loggedUser.role === 'patient') {
      navigateTo('patient');
    } else {
      navigateTo('doctor');
    }
  });

  logoutBtn.addEventListener('click', () => {
    state.currentUser = null;
    updateAuthUI();
    navigateTo('landing');
  });

  // --- MODEL HUB CONFIGURATIONS ---
  if (patientModelSelect) {
    patientModelSelect.addEventListener('change', (e) => {
      state.selectedModel = e.target.value;
    });
  }

  if (patientChatbotSelect) {
    patientChatbotSelect.addEventListener('change', (e) => {
      state.selectedChatbot = e.target.value;
      chatModelLabel.textContent = state.selectedChatbot === 'biogpt' ? 'BioGPT' : 'MedAlpaca';
      triggerBotGreeting();
    });
  }

  // --- IMAGE SELECTION & DRAG-DROP ---
  const handleSelectedFile = (file) => {
    if (!file.type.match('image.*')) {
      alert('Error: Please upload a valid image file (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Error: File exceeds maximum size of 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      state.currentScanImage = e.target.result;
      state.currentScanName = file.name;
      // Deduce type by filename or generic
      const lowerName = file.name.toLowerCase();
      if (lowerName.includes('ecg')) {
        state.currentScanType = 'ecg';
      } else if (lowerName.includes('xray') || lowerName.includes('x-ray') || lowerName.includes('chest')) {
        state.currentScanType = 'xray';
      } else if (lowerName.includes('mri') || lowerName.includes('cardiac')) {
        state.currentScanType = 'mri';
      } else {
        state.currentScanType = 'generic';
      }
      displayImageInScanner();
    };
    reader.readAsDataURL(file);
  };

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      handleSelectedFile(e.dataTransfer.files[0]);
    }
  });

  dropZone.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleSelectedFile(e.target.files[0]);
    }
  });

  // Sample Chip Picker
  sampleChips.forEach(chip => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const type = chip.getAttribute('data-type');
      state.currentScanType = type;
      state.currentScanImage = `assets/sample_${type}.png`;
      state.currentScanName = `sample_${type}.png`;
      displayImageInScanner();
    });
  });

  const displayImageInScanner = () => {
    scannerPlaceholder.style.display = 'none';
    scannerImgContainer.style.display = 'block';
    scannerImage.src = state.currentScanImage;
    
    // Clear canvas
    const ctx = heatmapCanvas.getContext('2d');
    ctx.clearRect(0, 0, heatmapCanvas.width, heatmapCanvas.height);
    heatmapCanvas.style.display = 'none';
    heatmapToggle.checked = false;

    // Reset prediction results
    resultsCard.style.display = 'none';
    progressBarWrapper.style.display = 'none';
    
    // Clear logs
    logFeed.innerHTML = '<div class="log-line system">[SYSTEM] Ready to scan. Select AI model config and press "Run AI Scan".</div>';
    
    // Reset Chatbot
    state.chatHistory = [];
    renderChatHistory();
    chatSuggestions.innerHTML = '';
  };

  // --- CANVAS HEATMAP DRAWING ---
  const generateHeatmap = () => {
    const ctx = heatmapCanvas.getContext('2d');
    const w = heatmapCanvas.width;
    const h = heatmapCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Depending on scan type, draw relevant glowing clusters representing transformer self-attention blocks
    const points = [];
    if (state.currentScanType === 'ecg') {
      // Wave spikes attention dots
      points.push({ x: w * 0.25, y: h * 0.5, r: 40, weight: 0.8 });
      points.push({ x: w * 0.38, y: h * 0.42, r: 30, weight: 0.95 });
      points.push({ x: w * 0.55, y: h * 0.65, r: 35, weight: 0.7 });
      points.push({ x: w * 0.72, y: h * 0.38, r: 45, weight: 0.9 });
    } else if (state.currentScanType === 'xray') {
      // Heart silhouette & congestion fields
      points.push({ x: w * 0.52, y: h * 0.55, r: 70, weight: 0.9 }); // Heart
      points.push({ x: w * 0.4, y: h * 0.48, r: 50, weight: 0.5 }); // Left Hilum
      points.push({ x: w * 0.62, y: h * 0.6, r: 40, weight: 0.6 }); // Right Base
    } else if (state.currentScanType === 'mri') {
      // Ventricle borders and myocardium walls
      points.push({ x: w * 0.5, y: h * 0.5, r: 60, weight: 0.95 }); // Left Ventricle
      points.push({ x: w * 0.42, y: h * 0.45, r: 35, weight: 0.8 }); // Septal border
      points.push({ x: w * 0.58, y: h * 0.55, r: 30, weight: 0.75 }); // Posterior wall
    } else {
      // Generic random points
      points.push({ x: w * 0.45, y: h * 0.48, r: 55, weight: 0.8 });
      points.push({ x: w * 0.55, y: h * 0.52, r: 45, weight: 0.7 });
    }

    points.forEach(pt => {
      // Create radial gradient for smooth heat blob
      const grad = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, pt.r);
      // Colors: Red -> Yellow -> Green -> Transparent
      const alpha = pt.weight;
      grad.addColorStop(0, `rgba(255, 33, 86, ${alpha * 0.85})`);
      grad.addColorStop(0.3, `rgba(255, 179, 0, ${alpha * 0.6})`);
      grad.addColorStop(0.6, `rgba(0, 230, 118, ${alpha * 0.25})`);
      grad.addColorStop(1, 'rgba(0, 230, 118, 0)');
      
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  heatmapToggle.addEventListener('change', () => {
    heatmapCanvas.style.display = heatmapToggle.checked ? 'block' : 'none';
  });

  // --- SCAN RUN SIMULATOR ---
  const addLogLine = (text, type = 'info') => {
    const line = document.createElement('div');
    line.className = `log-line ${type}`;
    line.textContent = `[${new Date().toLocaleTimeString()}] ${text}`;
    logFeed.appendChild(line);
    logFeed.scrollTop = logFeed.scrollHeight;
  };

  scanActionBtn.addEventListener('click', () => {
    if (!state.currentScanImage) {
      alert('Please upload or select a sample image first.');
      return;
    }
    if (state.isScanning) return;

    state.isScanning = true;
    scanActionBtn.disabled = true;
    scanActionBtn.textContent = 'Scanning...';
    progressBarWrapper.style.display = 'block';
    progressFill.style.width = '0%';
    progressText.textContent = '0%';
    scanLine.classList.add('scanning');
    
    // Clear heatmap
    heatmapCanvas.style.display = 'none';
    heatmapToggle.checked = false;

    // Build logs sequence
    const modelLabel = state.selectedModel === 'vit' ? 'Vision Transformer (ViT)' : 
                       state.selectedModel === 'resnet' ? 'ResNet-50' : 'DenseNet121';

    const logSteps = [
      { p: 10, msg: `Initializing CUDA session and tensor buffers...`, delay: 200 },
      { p: 25, msg: `Loading model parameters from HuggingFace Hub: ${modelLabel}...`, delay: 400 },
      { p: 40, msg: `Preprocessing scan input to tensor [1, 3, 224, 224]...`, delay: 300 },
      { p: 55, msg: `Computing convolutional feature map embeddings...`, delay: 400 },
      { p: 75, msg: `Executing multi-head self-attention layer projection...`, delay: 400 },
      { p: 90, msg: `Calculating attention weights and diagnostic probabilities...`, delay: 300 },
      { p: 100, msg: `Inference finished. Synthesizing heatmaps...`, delay: 300 }
    ];

    let currentStepIdx = 0;

    const runStep = () => {
      if (currentStepIdx >= logSteps.length) {
        completeScan();
        return;
      }

      const step = logSteps[currentStepIdx];
      progressFill.style.width = `${step.p}%`;
      progressText.textContent = `${step.p}%`;
      addLogLine(step.msg, 'info');

      currentStepIdx++;
      setTimeout(runStep, step.delay);
    };

    runStep();
  });

  const completeScan = () => {
    state.isScanning = false;
    scanActionBtn.disabled = false;
    scanActionBtn.textContent = 'Run AI Scan';
    scanLine.classList.remove('scanning');
    
    // Render Heatmap
    generateHeatmap();
    heatmapCanvas.style.display = 'block';
    heatmapToggle.checked = true;

    // Compute mock diagnosis results depending on current scan type
    let diagnosis = 'Normal Cardio Profile';
    let risk = 12;
    let anomalies = ['None - Normal Sinus Rhythm'];

    if (state.currentScanType === 'ecg') {
      diagnosis = 'Heart Disease Detected';
      risk = 78;
      anomalies = ['Arrhythmia (ST-Elevation)', 'Irregular R-R Intervals'];
    } else if (state.currentScanType === 'xray') {
      diagnosis = 'Heart Disease Detected';
      risk = 64;
      anomalies = ['Cardiomegaly (Enlarged Heart)', 'Pulmonary Congestion'];
    } else if (state.currentScanType === 'mri') {
      diagnosis = 'Heart Disease Detected';
      risk = 84;
      anomalies = ['Myocardial Infarction Damage', 'Reduced LVEF (<45%)'];
    } else {
      diagnosis = 'Normal Cardio Profile';
      risk = 15;
      anomalies = ['None - Minor sinus tachycardia observed'];
    }

    state.scanResults = {
      id: 'REC-' + Math.floor(100 + Math.random() * 900),
      patientName: state.currentUser ? state.currentUser.name : 'Guest Patient',
      patientId: state.currentUser ? state.currentUser.patientId : 'PT-GUEST',
      age: state.currentUser ? state.currentUser.age : 40,
      gender: state.currentUser ? state.currentUser.gender : 'Unknown',
      scanType: state.currentScanType.toUpperCase() + ' Scan',
      imagePath: state.currentScanImage,
      modelUsed: state.selectedModel === 'vit' ? 'Vision Transformer (ViT)' : 
                 state.selectedModel === 'resnet' ? 'ResNet-50' : 'DenseNet121',
      chatbotUsed: state.selectedChatbot === 'biogpt' ? 'BioGPT' : 'MedAlpaca',
      riskScore: risk,
      diagnosis: diagnosis,
      anomalies: anomalies,
      date: new Date().toISOString().split('T')[0],
      status: 'pending',
      chatbotTranscript: [],
      doctorNotes: '',
      doctorApproved: null,
      doctorName: ''
    };

    // Render results pane
    resultsCard.style.display = 'block';
    diagnosisBadge.textContent = diagnosis;
    diagnosisBadge.className = `diagnosis-badge ${risk > 40 ? 'anomaly' : 'normal'}`;
    probabilityVal.textContent = `${risk}%`;
    probabilityVal.className = `metric-val ${risk > 40 ? 'color-primary' : 'color-success'}`;
    
    anomaliesTags.innerHTML = '';
    anomalies.forEach(anom => {
      const tag = document.createElement('span');
      tag.className = 'anomaly-tag';
      tag.textContent = anom;
      anomaliesTags.appendChild(tag);
    });

    addLogLine(`[SUCCESS] Disease Risk Probability: ${risk}%. Report compiled.`, 'success');

    // Add record to database if user is logged in
    if (state.currentUser && state.currentUser.role === 'patient') {
      database.unshift(state.scanResults);
      syncDatabase();
      renderPatientHistory();
    }

    // Trigger Initial Chatbot Message
    triggerBotGreeting();
  };

  // --- MEDICAL CHATBOT ASSISTANT ---
  const triggerBotGreeting = () => {
    const botModel = state.selectedChatbot === 'biogpt' ? 'BioGPT' : 'MedAlpaca';
    const clientName = state.currentUser ? state.currentUser.name : 'Guest';
    let greetingText = '';

    if (state.scanResults) {
      const isRisk = state.scanResults.riskScore > 40;
      greetingText = `Hello ${clientName}, I am ${botModel}, your clinical AI assistant. I have reviewed your ${state.scanResults.scanType} processed via ${state.scanResults.modelUsed}. The model indicates a **${state.scanResults.riskScore}%** probability of heart disease, suggesting **${state.scanResults.diagnosis}**. Detected features: *${state.scanResults.anomalies.join(', ')}*. How can I help clarify these results for you?`;
    } else {
      greetingText = `Hello ${clientName}. I am ${botModel}, an AI chatbot trained on biomedical literature. Please upload a cardiological scan above, or ask me questions about heart disease risks, symptoms, precautions, or public datasets.`;
    }

    state.chatHistory = [{ sender: 'bot', text: greetingText }];
    renderChatHistory();
    renderSuggestions();
  };

  const renderChatHistory = () => {
    chatMessages.innerHTML = '';
    
    // Disclaimer
    const disc = document.createElement('div');
    disc.className = 'message disclaimer';
    disc.textContent = `Disclaimer: This ${state.selectedChatbot === 'biogpt' ? 'BioGPT' : 'MedAlpaca'} simulation represents automated chatbot replies and is for informational purposes only. Do not rely on it as a substitute for professional clinical judgment.`;
    chatMessages.appendChild(disc);

    state.chatHistory.forEach(msg => {
      const bubble = document.createElement('div');
      bubble.className = `message ${msg.sender}`;
      bubble.innerHTML = msg.text.replace(/\n/g, '<br>');
      chatMessages.appendChild(bubble);
    });
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // Sync to active record in DB if exists
    if (state.scanResults && state.currentUser && state.currentUser.role === 'patient') {
      const record = database.find(r => r.id === state.scanResults.id);
      if (record) {
        record.chatbotTranscript = state.chatHistory;
        syncDatabase();
      }
    }
  };

  const renderSuggestions = () => {
    chatSuggestions.innerHTML = '';
    let prompts = [];
    
    if (state.scanResults) {
      prompts = [
        'Explain my results',
        'What precautions should I take?',
        'When should I consult a doctor?',
        'Show training datasets'
      ];
    } else {
      prompts = [
        'What are the risk factors of heart disease?',
        'Recommend public medical datasets',
        'Tell me about BioGPT model parameters'
      ];
    }

    prompts.forEach(p => {
      const btn = document.createElement('button');
      btn.className = 'suggestion-btn';
      btn.textContent = p;
      btn.addEventListener('click', () => {
        sendPatientMessage(p);
      });
      chatSuggestions.appendChild(btn);
    });
  };

  const sendPatientMessage = (text) => {
    if (!text.trim()) return;

    state.chatHistory.push({ sender: 'patient', text: text });
    renderChatHistory();

    // Show Typing Indicator
    const typingIndicator = document.createElement('div');
    typingIndicator.className = 'message bot';
    typingIndicator.innerHTML = `
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    `;
    chatMessages.appendChild(typingIndicator);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    setTimeout(() => {
      // Remove typing indicator
      chatMessages.removeChild(typingIndicator);
      
      const reply = generateBotResponse(text);
      state.chatHistory.push({ sender: 'bot', text: reply });
      renderChatHistory();
    }, 1200);
  };

  const generateBotResponse = (query) => {
    const q = query.toLowerCase();
    
    // Check suggestions first
    if (q.includes('explain my results')) {
      if (state.scanResults) {
        if (state.scanResults.riskScore > 40) {
          if (state.currentScanType === 'ecg') {
            return `Based on the ECG waveform analysis, the model detected **ST-segment elevation** and **arrhythmic intervals**.\n- ST-Elevation can indicate acute myocardial ischemia or coronary arterial blockage.\n- Arrhythmia indicates that the pacemaker cells of the heart are firing irregularly.\nThis combination contributes to the elevated risk of 78%.`;
          } else if (state.currentScanType === 'xray') {
            return `In the chest X-ray, the model detected **Cardiomegaly**.\n- This indicates that the heart's transverse diameter is enlarged (cardio-thoracic ratio > 0.50).\n- This enlargement often occurs as a compensatory mechanism for hypertension or cardiomyopathy.\n- The minor congestion indicates fluid buildup, correlating to a risk score of 64%.`;
          } else if (state.currentScanType === 'mri') {
            return `The Cardiac MRI shows **reduced Ejection Fraction** and localized ventricular **myocardial thinning**.\n- Left Ventricular Ejection Fraction (LVEF) below 45% suggests impaired systolic pump performance.\n- Localized wall thinning highlights potential prior scarring or ischemia. This correlates with the computed 84% heart disease probability.`;
          }
        } else {
          return `Your scan is categorized as **Normal**. The AI detected a risk of only ${state.scanResults.riskScore}%. No structural anomalies, ST elevations, or chamber enlargements were flagged.`;
        }
      }
      return "No active diagnostic scan records found. Please upload a scan image first.";
    }

    if (q.includes('precaution') || q.includes('avoid') || q.includes('prevent')) {
      if (state.scanResults && state.scanResults.riskScore > 40) {
        return `Important clinical precautions based on your high risk status:\n1. **Limit Stimulants**: Avoid excessive caffeine, alcohol, and nicotine which strain cardiac pacing.\n2. **Sodium Restriction**: Reduce daily sodium intake to manage blood volume and pressure.\n3. **Activity Moderation**: Engage in light walking but avoid heavy isometric weights until cleared by your physician.\n4. **Monitor Vitals**: Take daily blood pressure and heart rate readings.`;
      }
      return `Primary cardiology preventative measures:\n- **Dietary Balance**: Adhere to a Mediterranean-style diet high in omega-3s, soluble fiber, and low in trans fats.\n- **Regular Cardio**: Aim for 150 minutes of moderate aerobic exercise weekly.\n- **Vitals Screening**: Monitor fasting lipid panels, HbA1c, and resting blood pressure annually.`;
    }

    if (q.includes('consult') || q.includes('see a doctor') || q.includes('cardiologist')) {
      if (state.scanResults && state.scanResults.riskScore > 40) {
        return `**Yes, a clinical consultation is highly recommended.**\nYour computed risk score is ${state.scanResults.riskScore}%. This scan is currently queued in the Doctor Review portal. A physician must review these attention maps to confirm the diagnosis. If you experience active chest pain, jaw radiation, or shortness of breath, please visit emergency services immediately.`;
      }
      return "With a low risk score, an immediate cardiology consult is not strictly indicated. However, standard annual physical checks are always recommended to establish a baseline.";
    }

    if (q.includes('dataset') || q.includes('data') || q.includes('train')) {
      return `Our simulation models draw from public research datasets:\n1. **PTB-XL ECG Dataset**: 21,837 clinical 12-lead ECGs annotated for rhythm abnormalities.\n2. **NIH ChestX-ray14**: 112,120 frontal lung images annotated with 14 thoracic disease labels including Cardiomegaly.\n3. **UK Biobank Cardiac MRI**: Tens of thousands of multi-planar MRI records for ventricular volume contours.`;
    }

    if (q.includes('biogpt') || q.includes('medalpaca') || q.includes('model parameters')) {
      return `**Model Architecture Info**:\n- **BioGPT** is a domain-specific generative Transformer model pre-trained on millions of PubMed biomedical abstracts, optimizing NLP tasks for clinical dialog.\n- **MedAlpaca** is a fine-tuned LLaMA model utilizing flash-attention on medical instruction datasets, providing high-quality conversational responses.`;
    }

    // Keyword matching fallback
    if (q.includes('diet') || q.includes('eat') || q.includes('food')) {
      return `Recommended diet protocols for heart health:\n- Consume leafy greens, whole grains, nuts, and fatty fish (salmon, mackerel).\n- Replace butter with extra virgin olive oil.\n- Strictly avoid processed meats, high-fructose corn syrups, and hydrogenated oils.`;
    }

    if (q.includes('pain') || q.includes('chest') || q.includes('angina')) {
      return `**CRITICAL WARNING**: Any form of chest pain or compression (angina) can indicate acute myocardial ischemia. If pain lasts more than 5 minutes or radiates to the neck, jaw, or left arm, call emergency services (911) immediately. Do not wait for chatbot calculations.`;
    }

    if (q.includes('exercise') || q.includes('workout') || q.includes('run')) {
      return `Exercise increases cardiovascular efficiency, capillary density, and HDL levels. If you have been flagged with a high AI risk score, stick to low-intensity walking or cycling, and obtain a doctor's clearance before any high-intensity training.`;
    }

    if (q.includes('symptom') || q.includes('signs')) {
      return `Common cardiorespiratory warning signs include:\n- Shortness of breath (dyspnea) on minimal exertion\n- Palpitations or fluttering sensations in the chest\n- Dizziness, lightheadedness, or sudden syncope\n- Swelling in the lower extremities (edema)`;
    }

    return `I hear your question. As a clinical AI assistant, I can provide literature references about cardiology, diagnosis methods, and datasets. If you have questions about your scan results, click "Explain my results" or "What precautions should I take?".`;
  };

  chatSendBtn.addEventListener('click', () => {
    const text = chatInput.value;
    if (text.trim()) {
      sendPatientMessage(text);
      chatInput.value = '';
    }
  });

  chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const text = chatInput.value;
      if (text.trim()) {
        sendPatientMessage(text);
        chatInput.value = '';
      }
    }
  });

  // --- PATIENT HISTORY DASHBOARD ---
  const renderPatientHistory = () => {
    if (!state.currentUser || state.currentUser.role !== 'patient') return;

    // Filter database for current patient's records
    state.patientHistory = database.filter(rec => rec.patientName === state.currentUser.name);
    
    historyTableBody.innerHTML = '';
    if (state.patientHistory.length === 0) {
      historyTableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No records found. Upload an image above to run a scan.</td></tr>`;
      return;
    }

    state.patientHistory.forEach(rec => {
      const tr = document.createElement('tr');
      
      const statusBadge = rec.status === 'verified' ? 
        `<span class="status-indicator verified">✓ Verified</span>` : 
        `<span class="status-indicator pending">⧗ Pending Review</span>`;

      tr.innerHTML = `
        <td><strong>${rec.id}</strong></td>
        <td>${rec.scanType}</td>
        <td>${rec.date}</td>
        <td><span class="risk-pill ${rec.riskScore > 70 ? 'high' : rec.riskScore > 40 ? 'med' : 'low'}">${rec.riskScore}% Risk</span></td>
        <td>${statusBadge}</td>
        <td>
          <button class="btn btn-outline btn-sm print-trigger" data-id="${rec.id}">Download Report</button>
        </td>
      `;

      // Print report handler
      tr.querySelector('.print-trigger').addEventListener('click', () => {
        compileAndPrintReport(rec);
      });

      historyTableBody.appendChild(tr);
    });
  };

  // --- DOCTOR TRIAGE QUEUE & WORKSPACE ---
  const renderDoctorQueue = () => {
    if (!state.currentUser || state.currentUser.role !== 'doctor') return;

    // Sort queue by risk score descending (triage priority)
    state.patientQueue = [...database].sort((a, b) => b.riskScore - a.riskScore);
    
    queueList.innerHTML = '';
    if (state.patientQueue.length === 0) {
      queueList.innerHTML = `<p style="text-align: center; color: var(--text-muted);">No submissions in the triage queue.</p>`;
      return;
    }

    state.patientQueue.forEach(rec => {
      const item = document.createElement('div');
      
      let activeClass = '';
      if (state.selectedPatientRecord && state.selectedPatientRecord.id === rec.id) {
        activeClass = 'active';
      }

      const riskClass = rec.riskScore > 70 ? 'high' : rec.riskScore > 40 ? 'med' : 'low';
      const statusSymbol = rec.status === 'verified' ? '✓' : '⧗';

      item.className = `queue-item ${activeClass}`;
      item.innerHTML = `
        <div class="queue-header">
          <span class="patient-name">${rec.patientName} (${rec.age}y, ${rec.gender.substring(0,1)})</span>
          <span class="risk-pill ${riskClass}">${rec.riskScore}% Risk</span>
        </div>
        <div class="queue-meta">
          <span>${rec.scanType} [${rec.id}]</span>
          <span>Status: ${rec.status.toUpperCase()} ${statusSymbol}</span>
        </div>
      `;

      item.addEventListener('click', () => {
        selectPatientInDoctorWorkspace(rec);
        // Toggle active class visually
        document.querySelectorAll('.queue-item').forEach(qi => qi.classList.remove('active'));
        item.classList.add('active');
      });

      queueList.appendChild(item);
    });
  };

  const selectPatientInDoctorWorkspace = (record) => {
    state.selectedPatientRecord = record;
    workareaEmpty.style.display = 'none';
    doctorWorkspacePanel.style.display = 'flex';

    // Populate data
    evalPatientName.textContent = record.patientName;
    evalPatientMeta.textContent = `ID: ${record.patientId} | Age: ${record.age} | Gender: ${record.gender} | Date: ${record.date}`;
    evalScanType.textContent = record.scanType;
    evalModel.textContent = record.modelUsed;
    evalImg.src = record.imagePath;

    evalDiagVal.textContent = record.diagnosis;
    evalDiagVal.className = record.riskScore > 40 ? 'color-primary' : 'color-success';
    evalRiskVal.textContent = `${record.riskScore}%`;
    evalRiskVal.className = `metric-val ${record.riskScore > 40 ? 'color-primary' : 'color-success'}`;

    evalAnomalies.innerHTML = '';
    record.anomalies.forEach(anom => {
      const tag = document.createElement('span');
      tag.className = 'anomaly-tag';
      tag.textContent = anom;
      evalAnomalies.appendChild(tag);
    });

    // Populate chatbot transcript
    evalChatHistory.innerHTML = '';
    if (record.chatbotTranscript && record.chatbotTranscript.length > 0) {
      record.chatbotTranscript.forEach(msg => {
        const bubble = document.createElement('div');
        bubble.className = `eval-chat-bubble ${msg.sender}`;
        bubble.innerHTML = `<div class="sender">${msg.sender.toUpperCase()}</div><div>${msg.text}</div>`;
        evalChatHistory.appendChild(bubble);
      });
    } else {
      evalChatHistory.innerHTML = `<p style="color: var(--text-muted); font-size: 0.8rem;">No chatbot conversations recorded for this scan.</p>`;
    }

    // Populate Sign-off inputs
    docDecisionToggle.checked = record.doctorApproved !== false; // default true
    clinicalNotes.value = record.doctorNotes || '';
    docSignature.value = record.doctorName || (state.currentUser ? state.currentUser.name : '');
  };

  docSubmitBtn.addEventListener('click', () => {
    if (!state.selectedPatientRecord) return;
    if (!docSignature.value.trim()) {
      alert('Please fill out the signature box to finalize the report.');
      return;
    }

    // Update record in database
    const dbRecord = database.find(r => r.id === state.selectedPatientRecord.id);
    if (dbRecord) {
      dbRecord.status = 'verified';
      dbRecord.doctorApproved = docDecisionToggle.checked;
      dbRecord.doctorNotes = clinicalNotes.value.trim();
      dbRecord.doctorName = docSignature.value.trim();

      // Adjust risk diagnosis based on doctor overruled switch
      if (!dbRecord.doctorApproved && dbRecord.diagnosis.includes('Detected')) {
        dbRecord.diagnosis = 'Normal Cardio Profile (Doctor Overruled)';
      }

      syncDatabase();
      alert('Clinical report signed off successfully! Patient record has been updated.');
      
      // Reload lists
      renderDoctorQueue();
    }
  });

  // --- PDF REPORT GENERATION & PRINTING ---
  const compileAndPrintReport = (record) => {
    // Populate the hidden printable container with current patient and diagnosis data
    const approvedText = record.doctorApproved === true ? 'APPROVED / CONFIRMED' : 
                         record.doctorApproved === false ? 'OVERRULED / REJECTED' : 'PENDING REVIEW';
    
    let chatHtml = '';
    if (record.chatbotTranscript && record.chatbotTranscript.length > 0) {
      record.chatbotTranscript.forEach(msg => {
        chatHtml += `
          <div class="report-chat-line">
            <strong>${msg.sender.toUpperCase()}:</strong> ${msg.text}
          </div>
        `;
      });
    } else {
      chatHtml = '<p>No chatbot transcript recorded.</p>';
    }

    printReportContainer.innerHTML = `
      <div class="clinical-report-wrapper">
        <div class="report-header">
          <div class="report-hospital">
            <h2>METROPOLITAN HEART INSTITUTE</h2>
            <p>Clinical Cardiology & Diagnostic Imaging Division</p>
            <p>100 Medical Plaza, Suite 400 | Heart Nest Integration</p>
          </div>
          <div class="report-title">
            <h1>CLINICAL REPORT</h1>
            <p>Record ID: <strong>${record.id}</strong></p>
            <p>Date: ${record.date}</p>
          </div>
        </div>

        <div class="report-patient-info">
          <div class="info-field">
            <strong>Patient Name</strong>
            <span>${record.patientName}</span>
          </div>
          <div class="info-field">
            <strong>Patient ID</strong>
            <span>${record.patientId}</span>
          </div>
          <div class="info-field">
            <strong>Age / Gender</strong>
            <span>${record.age} yrs / ${record.gender}</span>
          </div>
          <div class="info-field">
            <strong>Scan Modality</strong>
            <span>${record.scanType}</span>
          </div>
        </div>

        <div class="report-body-layout">
          <div class="report-scan-column">
            <h4>Diagnostic Scan Thumbnail</h4>
            <div class="report-scan-box">
              <img src="${record.imagePath}" alt="Scan File">
              <!-- Simulate drawing a static red box or annotation highlighting focus -->
              <div class="report-heatmap-overlay" style="background: radial-gradient(circle, rgba(255, 51, 102, 0.4) 20%, transparent 60%);"></div>
            </div>
            <p style="font-size: 0.75rem; color: #555; text-align: center;">Figure 1: Heart Nest Attention Weights Activation Map overlay</p>
          </div>

          <div class="report-details-column">
            <h4>AI Prediction Metrics</h4>
            <div class="report-summary-box">
              <p><strong>Model Engine:</strong> ${record.modelUsed}</p>
              <p><strong>Chatbot Engine:</strong> ${record.chatbotUsed}</p>
              <p><strong>Computed Heart Disease Risk:</strong> <span class="diag-val ${record.riskScore > 40 ? '' : 'normal'}">${record.riskScore}%</span></p>
              <p><strong>Initial Classification:</strong> <strong>${record.diagnosis}</strong></p>
              <p><strong>Detected Anomalies:</strong> ${record.anomalies.join(', ')}</p>
            </div>

            <h4>Interactive Chatbot Dialogue Log</h4>
            <div class="report-chat-logs">
              ${chatHtml}
            </div>
          </div>
        </div>

        <div class="report-doctor-notes">
          <h4>Clinical Validation & Doctor Sign-off</h4>
          <p><strong>Validation Status:</strong> ${approvedText}</p>
          <p><strong>Physician Clinical Notes:</strong></p>
          <p style="margin-top: 6px; line-height: 1.45; font-style: italic; color: #111;">
            ${record.doctorNotes || 'No notes added. Report is pending physician review.'}
          </p>
        </div>

        <div class="report-signature-block">
          <div class="sig-line">
            <p>Chief Cardiology Officer Signature</p>
          </div>
          <div class="sig-line">
            ${record.doctorName ? `<span class="sig-font">${record.doctorName}</span>` : '<span>PENDING REVIEW</span>'}
            <p>Signed Off By</p>
          </div>
        </div>

        <div class="report-footer">
          <p>This document is generated by Heart Nest under medical practitioner supervision. Direct digital prints are clinical records.</p>
        </div>
      </div>
    `;

    // Trigger Print
    window.print();
  };

  // --- INITIAL LOADING ROUTING ---
  // Default load to Landing Page
  navigateTo('landing');
  updateAuthUI();
  triggerBotGreeting();
});
