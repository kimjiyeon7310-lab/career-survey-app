// ==========================================
// 진로체험 종합 시스템 로직 (app.js)
// ==========================================

// 기본 문항 5개 (보편적인 만족도 조사 표준 문항)
const DEFAULT_QUESTIONS = [
  { id: 1, text: "이번 진로체험 프로그램은 나의 진로 탐색 및 관심 분야 설정에 도움이 되었습니까?", category: "진로적합성" },
  { id: 2, text: "단순 강의 위주가 아닌, 직접 실습하고 체험할 수 있는 활동이 충실하게 진행되었습니까?", category: "체험실습도" },
  { id: 3, text: "강사님의 설명이 학생 눈높이에 맞고 질문에 친절하고 전문적으로 지도해 주셨습니까?", category: "강사전문성" },
  { id: 4, text: "체험 공간, 실습 기자재, 준비물 및 시간 운영이 쾌적하고 원활하였습니까?", category: "운영환경" },
  { id: 5, text: "전반적으로 본 진로체험에 만족하며, 다른 친구에게 추천하거나 재참여하고 싶습니까?", category: "종합만족도" }
];

// 기본 개설 프로그램 목록
const DEFAULT_PROGRAMS = [
  "인공지능(AI) & 자율주행 로봇 코딩",
  "생명과학 & 바이오 신약 개발 체험",
  "디지털 웹툰 & 3D 캐릭터 애니메이션",
  "스마트 친환경 에너지 & 미래 모빌리티",
  "청소년 스타트업 창업 & 소셜 벤처 기획"
];

// 기본 샘플 명렬표 (가상 테스트용)
const SAMPLE_ROSTER = `10101, 김가상
10102, 이예시
10103, 박샘플
10104, 최테스트
10105, 정체험`;

// 전역 상태 관리
let state = {
  questions: [],
  programs: [],
  roster: [], // [{ id: '10101', name: '김가상' }]
  preferences: [], // [{ studentId, name, program, reason, timestamp }]
  satisfactions: [], // [{ studentId, name, program, scores: [5,4,5,4,5], feedback, timestamp }]
  geminiApiKey: ""
};

// 차트 인스턴스 보관
let barChartInstance = null;
let radarChartInstance = null;
let pieChartInstance = null;

// ==========================================
// 초기화 및 데이터 로드
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  loadStoredData();
  renderPreferencePrograms();
  renderSatisfactionPrograms();
  renderSurveyQuestions();
  renderQuestionEditInputs();
  renderProgramListTextarea();
  renderRosterTextarea();
  refreshDashboard();
});

function loadStoredData() {
  const savedQuestions = localStorage.getItem("career_questions");
  state.questions = savedQuestions ? JSON.parse(savedQuestions) : [...DEFAULT_QUESTIONS];

  const savedPrograms = localStorage.getItem("career_programs");
  state.programs = savedPrograms ? JSON.parse(savedPrograms) : [...DEFAULT_PROGRAMS];

  const savedRoster = localStorage.getItem("career_roster");
  if (savedRoster) {
    state.roster = JSON.parse(savedRoster);
  } else {
    state.roster = parseRosterText(SAMPLE_ROSTER);
    localStorage.setItem("career_roster", JSON.stringify(state.roster));
  }

  const savedPreferences = localStorage.getItem("career_preferences");
  state.preferences = savedPreferences ? JSON.parse(savedPreferences) : [];

  const savedSatisfactions = localStorage.getItem("career_satisfactions");
  state.satisfactions = savedSatisfactions ? JSON.parse(savedSatisfactions) : [];

  state.geminiApiKey = localStorage.getItem("career_gemini_key") || "";
  if (document.getElementById("geminiApiKey")) {
    document.getElementById("geminiApiKey").value = state.geminiApiKey;
  }

  // 초기 더미 만족도 응답 일부 생성 (샘플 명렬표의 70% 정도 응답)
  if (state.satisfactions.length === 0 && state.roster.length > 0) {
    seedInitialResponses();
  }
}

function seedInitialResponses() {
  // 약 22명 사전/사후 데이터 자동 시드
  const respondCount = Math.floor(state.roster.length * 0.73);
  for (let i = 0; i < respondCount; i++) {
    const student = state.roster[i];
    const program = state.programs[i % state.programs.length];
    
    // 사전 희망
    state.preferences.push({
      studentId: student.id,
      name: student.name,
      program: program,
      reason: "평소 관심이 많았던 분야라 직접 경험해보고 싶습니다.",
      timestamp: new Date().toISOString()
    });

    // 사후 만족도 (4~5점 위주)
    const s1 = Math.random() > 0.15 ? 5 : 4;
    const s2 = Math.random() > 0.25 ? 5 : (Math.random() > 0.2 ? 4 : 3);
    const s3 = Math.random() > 0.1 ? 5 : 4;
    const s4 = Math.random() > 0.3 ? 5 : 4;
    const s5 = Math.random() > 0.15 ? 5 : 4;

    state.satisfactions.push({
      studentId: student.id,
      name: student.name,
      program: program,
      scores: [s1, s2, s3, s4, s5],
      feedback: i % 3 === 0 ? "실습 시간이 재미있었고 진로를 정하는데 큰 확신이 생겼습니다." : "",
      timestamp: new Date().toISOString()
    });
  }
  localStorage.setItem("career_preferences", JSON.stringify(state.preferences));
  localStorage.setItem("career_satisfactions", JSON.stringify(state.satisfactions));
}

// ==========================================
// 탭 전환 네비게이션
// ==========================================
function switchTab(tabName) {
  const tabs = ["pref", "satisfaction", "admin", "manage"];
  tabs.forEach(t => {
    const el = document.getElementById(`tab-${t}`);
    const navBtn = document.getElementById(`nav-${t}`);
    if (t === tabName) {
      el.classList.remove("hidden");
      if (navBtn) {
        navBtn.classList.add("bg-white/20", "text-white");
        navBtn.classList.remove("text-indigo-100");
      }
    } else {
      el.classList.add("hidden");
      if (navBtn) {
        navBtn.classList.remove("bg-white/20", "text-white");
        navBtn.classList.add("text-indigo-100");
      }
    }
  });

  if (tabName === "admin") {
    refreshDashboard();
  }
}

// ==========================================
// 1단계: 사전 희망조사 처리
// ==========================================
function renderPreferencePrograms() {
  const container = document.getElementById("prefProgramsList");
  if (!container) return;
  container.innerHTML = state.programs.map((prog, idx) => `
    <label class="flex items-center p-3.5 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200 cursor-pointer transition">
      <input type="radio" name="prefProgram" value="${prog}" ${idx === 0 ? "checked" : ""} class="w-4 h-4 text-indigo-600 focus:ring-indigo-500">
      <span class="ml-3 text-sm font-semibold text-slate-800">${prog}</span>
    </label>
  `).join("");
}

function submitPreference(e) {
  e.preventDefault();
  const studentId = document.getElementById("prefStudentId").value.trim();
  const name = document.getElementById("prefStudentName").value.trim();
  const selectedProg = document.querySelector('input[name="prefProgram"]:checked');
  const reason = document.getElementById("prefReason").value.trim();

  if (!studentId || !name || !selectedProg) {
    alert("학번, 이름, 희망 프로그램을 모두 확인해주세요.");
    return;
  }

  // 기존 제출 확인 및 갱신
  const existingIndex = state.preferences.findIndex(p => p.studentId === studentId);
  const dataObj = {
    studentId,
    name,
    program: selectedProg.value,
    reason,
    timestamp: new Date().toISOString()
  };

  if (existingIndex >= 0) {
    state.preferences[existingIndex] = dataObj;
    alert(`[${name}] 학생의 진로체험 희망조사가 수정되었습니다.`);
  } else {
    state.preferences.push(dataObj);
    alert(`[${name}] 학생의 진로체험 희망조사가 성공적으로 제출되었습니다!`);
  }

  localStorage.setItem("career_preferences", JSON.stringify(state.preferences));
  document.getElementById("prefForm").reset();
  renderPreferencePrograms();
}

// ==========================================
// 2단계: 사후 만족도 조사 처리
// ==========================================
function renderSatisfactionPrograms() {
  const select = document.getElementById("satProgram");
  if (!select) return;
  select.innerHTML = `<option value="">선택하세요</option>` + state.programs.map(p => `
    <option value="${p}">${p}</option>
  `).join("");
}

function renderSurveyQuestions() {
  const container = document.getElementById("surveyQuestionsContainer");
  if (!container) return;

  container.innerHTML = state.questions.map((q, qIndex) => `
    <div class="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
      <div class="flex items-start gap-2">
        <span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold shrink-0">
          ${qIndex + 1}
        </span>
        <div class="flex-1">
          <p class="text-sm font-semibold text-slate-800">${q.text}</p>
          <span class="text-[11px] text-emerald-600 font-medium">[${q.category || '평가'}]</span>
        </div>
      </div>

      <!-- 5점 척도 선택 버튼 그룹 -->
      <div class="grid grid-cols-5 gap-2 pt-1">
        ${[1, 2, 3, 4, 5].map(score => `
          <label class="cursor-pointer">
            <input type="radio" name="q_${q.id}" value="${score}" required class="peer hidden" onchange="updateScoreHighlight(${q.id}, ${score})">
            <div id="btn_${q.id}_${score}" class="score-btn flex flex-col items-center justify-center py-2 px-1 border border-slate-200 rounded-lg text-center bg-white hover:bg-slate-100 text-slate-700 peer-checked:bg-emerald-600 peer-checked:text-white peer-checked:border-emerald-600 transition">
              <span class="text-xs md:text-sm font-bold">${score}점</span>
              <span class="text-[10px] hidden md:inline text-slate-400 peer-checked:text-emerald-100">
                ${score === 1 ? '매우불만' : score === 2 ? '불만' : score === 3 ? '보통' : score === 4 ? '만족' : '매우만족'}
              </span>
            </div>
          </label>
        `).join("")}
      </div>
    </div>
  `).join("");
}

function updateScoreHighlight(questionId, score) {
  // 라디오 peer 스타일로 기본 처리됨
}

function autoFillStudentInfo() {
  const sid = document.getElementById("satStudentId").value.trim();
  if (!sid) return;

  // 1. 사전 희망조사 기록에서 매칭
  const pref = state.preferences.find(p => p.studentId === sid);
  if (pref) {
    document.getElementById("satStudentName").value = pref.name;
    document.getElementById("satProgram").value = pref.program;
    return;
  }

  // 2. 명렬표에서 이름 매칭
  const inRoster = state.roster.find(r => r.id === sid);
  if (inRoster) {
    document.getElementById("satStudentName").value = inRoster.name;
  }
}

function submitSatisfaction(e) {
  e.preventDefault();
  const studentId = document.getElementById("satStudentId").value.trim();
  const name = document.getElementById("satStudentName").value.trim();
  const program = document.getElementById("satProgram").value;
  const feedback = document.getElementById("satFeedback").value.trim();

  if (!studentId || !name || !program) {
    alert("학번, 이름, 참여 프로그램을 입력해주세요.");
    return;
  }

  // 5문항 점수 추출
  const scores = [];
  for (let q of state.questions) {
    const selected = document.querySelector(`input[name="q_${q.id}"]:checked`);
    if (!selected) {
      alert(`[문항 ${q.id}]에 평점을 선택해주세요.`);
      return;
    }
    scores.push(Number(selected.value));
  }

  const existingIdx = state.satisfactions.findIndex(s => s.studentId === studentId);
  const record = {
    studentId,
    name,
    program,
    scores,
    feedback,
    timestamp: new Date().toISOString()
  };

  if (existingIdx >= 0) {
    state.satisfactions[existingIdx] = record;
    alert(`[${name}] 학생의 만족도 평가가 갱신되었습니다.`);
  } else {
    state.satisfactions.push(record);
    alert(`[${name}] 학생의 만족도 평가가 완료되었습니다. 참여해주셔서 감사합니다!`);
  }

  localStorage.setItem("career_satisfactions", JSON.stringify(state.satisfactions));
  document.getElementById("satForm").reset();
  renderSurveyQuestions();
}

// ==========================================
// 3단계: 통계 대시보드 및 미참여자 추적
// ==========================================
function refreshDashboard() {
  const totalRoster = state.roster.length;
  const completedList = state.satisfactions;
  const completedCount = completedList.length;

  // 1. 미참여 학생 계산: 명렬표에 있으나 만족도 조사 미응답자
  const completedIds = new Set(completedList.map(s => s.studentId));
  const missingStudents = state.roster.filter(s => !completedIds.has(s.id));

  // 상단 카드 업데이트
  document.getElementById("statTotalStudents").textContent = `${totalRoster}명`;
  document.getElementById("statCompletedStudents").textContent = `${completedCount}명`;
  document.getElementById("statMissingStudents").textContent = `${missingStudents.length}명`;

  const rate = totalRoster > 0 ? ((completedCount / totalRoster) * 100).toFixed(1) : 0;
  document.getElementById("statResponseRate").textContent = `응답률: ${rate}%`;

  // 전체 평균 점수 계산
  let overallAvg = 0;
  if (completedCount > 0) {
    const totalScoreSum = completedList.reduce((acc, cur) => {
      return acc + cur.scores.reduce((a, b) => a + b, 0);
    }, 0);
    const totalAnswerCount = completedCount * state.questions.length;
    overallAvg = (totalScoreSum / totalAnswerCount).toFixed(2);
  }
  document.getElementById("statAverageScore").textContent = `${overallAvg} / 5.0`;

  // 미참여 학생 리스트 렌더링
  const missingContainer = document.getElementById("missingStudentsList");
  if (missingStudents.length === 0) {
    missingContainer.innerHTML = `<span class="text-xs text-emerald-600 font-bold p-2"><i class="fa-solid fa-circle-check"></i> 모든 명렬표 학생이 조사를 완료하였습니다!</span>`;
  } else {
    missingContainer.innerHTML = missingStudents.map(s => `
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-100/70 border border-red-200 text-red-800 rounded-lg text-xs font-semibold">
        <i class="fa-solid fa-user-xmark text-red-500"></i> ${s.id} ${s.name}
      </span>
    `).join("");
  }

  // 차트 렌더링
  renderCharts();
}

function copyMissingStudents() {
  const completedIds = new Set(state.satisfactions.map(s => s.studentId));
  const missing = state.roster.filter(s => !completedIds.has(s.id));
  if (missing.length === 0) {
    alert("미참여 학생이 없습니다.");
    return;
  }
  const text = missing.map(s => `${s.id}\t${s.name}`).join("\n");
  navigator.clipboard.writeText(text).then(() => {
    alert(`미참여 학생 ${missing.length}명의 명단이 클립보드에 복사되었습니다.`);
  }).catch(() => {
    alert("복사 권한이 차단되었습니다.");
  });
}

function calculateQuestionAverages() {
  const count = state.satisfactions.length;
  if (count === 0) return [0, 0, 0, 0, 0];

  const sumArray = [0, 0, 0, 0, 0];
  state.satisfactions.forEach(res => {
    res.scores.forEach((sc, idx) => {
      if (idx < 5) sumArray[idx] += sc;
    });
  });

  return sumArray.map(sum => (sum / count).toFixed(2));
}

function renderCharts() {
  const averages = calculateQuestionAverages();
  const labels = state.questions.map((q, i) => `Q${i + 1}. ${q.category || `문항${i+1}`}`);

  // 1. 막대 차트 (Bar Chart)
  const barCtx = document.getElementById("barChart").getContext("2d");
  if (barChartInstance) barChartInstance.destroy();

  barChartInstance = new Chart(barCtx, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [{
        label: "문항별 평균 만족도 (5점 만점)",
        data: averages,
        backgroundColor: [
          "rgba(79, 70, 229, 0.75)",
          "rgba(16, 185, 129, 0.75)",
          "rgba(245, 158, 11, 0.75)",
          "rgba(14, 165, 233, 0.75)",
          "rgba(168, 85, 247, 0.75)"
        ],
        borderColor: [
          "#4338ca",
          "#059669",
          "#d97706",
          "#0284c7",
          "#7e22ce"
        ],
        borderWidth: 1.5,
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          min: 0,
          max: 5,
          ticks: { stepSize: 1 }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => `평균: ${ctx.parsed.y}점`
          }
        }
      }
    }
  });

  // 2. 만족도 점수 분포 원형(도넛) 차트 (Pie / Doughnut Chart)
  const pieCanvas = document.getElementById("pieChart");
  if (pieCanvas) {
    const pieCtx = pieCanvas.getContext("2d");
    if (pieChartInstance) pieChartInstance.destroy();

    // 1점~5점 점수별 총 응답 수 집계
    const scoreCounts = [0, 0, 0, 0, 0]; // index 0 = 1점, index 4 = 5점
    let totalScoreAnswers = 0;
    state.satisfactions.forEach(res => {
      res.scores.forEach(sc => {
        if (sc >= 1 && sc <= 5) {
          scoreCounts[sc - 1]++;
          totalScoreAnswers++;
        }
      });
    });

    pieChartInstance = new Chart(pieCtx, {
      type: "doughnut",
      data: {
        labels: ["5점 (매우 만족)", "4점 (만족)", "3점 (보통)", "2점 (불만족)", "1점 (매우 불만족)"],
        datasets: [{
          data: [scoreCounts[4], scoreCounts[3], scoreCounts[2], scoreCounts[1], scoreCounts[0]],
          backgroundColor: [
            "#10b981", // 5점: 초록
            "#3b82f6", // 4점: 파랑
            "#f59e0b", // 3점: 주황
            "#f97316", // 2점: 주황-빨강
            "#ef4444"  // 1점: 빨강
          ],
          borderWidth: 2,
          borderColor: "#ffffff"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              boxWidth: 12,
              font: { size: 10 }
            }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const count = ctx.parsed;
                const pct = totalScoreAnswers > 0 ? ((count / totalScoreAnswers) * 100).toFixed(1) : 0;
                return ` ${ctx.label}: ${count}건 (${pct}%)`;
              }
            }
          }
        },
        cutout: "55%"
      }
    });
  }

  // 3. 레이더 차트 (Radar Chart)
  const radarCtx = document.getElementById("radarChart").getContext("2d");
  if (radarChartInstance) radarChartInstance.destroy();

  radarChartInstance = new Chart(radarCtx, {
    type: "radar",
    data: {
      labels: labels,
      datasets: [{
        label: "만족도 밸런스",
        data: averages,
        backgroundColor: "rgba(16, 185, 129, 0.2)",
        borderColor: "#10b981",
        pointBackgroundColor: "#059669",
        pointBorderColor: "#fff",
        pointHoverBackgroundColor: "#fff",
        pointHoverBorderColor: "#059669"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          min: 0,
          max: 5,
          ticks: { stepSize: 1 }
        }
      }
    }
  });
}

// ==========================================
// 4단계: Gemini API 연동 AI 결과보고서 작성
// ==========================================
async function generateAiReport() {
  const apiKey = state.geminiApiKey || (document.getElementById("geminiApiKey") ? document.getElementById("geminiApiKey").value.trim() : "");
  if (!apiKey) {
    alert("Gemini API 키가 설정되지 않았습니다. [설정 및 명렬표] 탭에서 API 키를 입력하거나 등록해주세요.");
    switchTab("manage");
    return;
  }

  const completed = state.satisfactions;
  if (completed.length === 0) {
    alert("아직 만족도 조사에 응답한 학생이 없습니다.");
    return;
  }

  const btn = document.getElementById("btnGenerateReport");
  btn.disabled = true;
  btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> 보고서 생성 중...`;

  const totalRoster = state.roster.length;
  const completedCount = completed.length;
  const completedIds = new Set(completed.map(s => s.studentId));
  const missingStudents = state.roster.filter(s => !completedIds.has(s.id));
  const averages = calculateQuestionAverages();

  // 피드백 샘플 추출
  const feedbacks = completed.filter(c => c.feedback).map(c => `- "${c.feedback}"`).slice(0, 10).join("\n");

  const prompt = `
당신은 교육청 및 중·고등학교의 진로체험 교육 전문 컨설턴트이자 수석 장학사입니다.
다음 학생 진로체험 만족도 조사 통계 데이터를 바탕으로, 학교장 및 교무회의에 제출할 수 있는 최고 수준의 [진로체험 운영 결과 및 종합 성과보고서]를 작성해주세요.

[통계 요약 데이터]
1. 전체 대상 학생: ${totalRoster}명
2. 참여 완료 학생: ${completedCount}명 (응답률: ${((completedCount / totalRoster) * 100).toFixed(1)}%)
3. 미참여(미응답) 학생 수: ${missingStudents.length}명
4. 문항별 5점 척도 만족도 평균:
${state.questions.map((q, i) => ` - [문항 ${i+1}] ${q.text} (영역: ${q.category}): ${averages[i]}점 / 5.0점`).join("\n")}
5. 개설 프로그램: ${state.programs.join(", ")}
6. 학생 주요 서술형 의견:
${feedbacks || "별도 서술형 의견 없음"}

[보고서 작성 필수 구성 요건]
1. **운영 개요 및 참여 현황 분석**: 총 참여율, 미참여 학생(${missingStudents.length}명)에 대한 사유 추정 및 독려 방안
2. **문항별 정량 만족도 심층 분석**: 가장 높은 평가를 받은 영역과 가장 낮은 평가를 받은 영역의 원인 분석
3. **핵심 성과 및 우수 사례**: 진로 탐색 및 실습 중심 교육이 학생들에게 미친 긍정적 영향
4. **문제점 및 개선 요구사항**: 시설, 환경, 시간 운영, 미응답 문제 등 보완점 도출
5. **차기 진로체험 프로그램을 위한 제언**: 다음 학기 운영을 위한 3가지 구체적 실행 로드맵

전문적이고 깔끔한 한국어 비즈니스/공문서 어조로, 소제목과 글머리 기호(마크다운 형식)를 사용하여 가독성 높게 작성해주세요. HTML 태그를 깔끔하게 포함해 서식화해도 좋습니다.
`;

  try {
    // 사용자가 지정한 gemini-3.6-flash 최우선 적용
    const candidateModels = ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3-flash-preview"];
    let data = null;
    let lastError = null;

    for (const model of candidateModels) {
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 2500
            }
          })
        });

        if (response.ok) {
          data = await response.json();
          break;
        } else {
          const errData = await response.json().catch(() => ({}));
          lastError = errData.error?.message || `HTTP ${response.status}`;
        }
      } catch (err) {
        lastError = err.message;
      }
    }

    if (!data) {
      throw new Error(lastError || "모든 모델 호출에 실패했습니다.");
    }

    const generatedMarkdown = data.candidates?.[0]?.content?.parts?.[0]?.text || "보고서 내용이 생성되지 않았습니다.";

    displayReport(generatedMarkdown);
  } catch (error) {
    console.error(error);
    alert(`보고서 생성 중 오류가 발생했습니다: ${error.message}\nAPI 키 또는 네트워크 상태를 확인해주세요.`);
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> AI 결과보고서 작성`;
  }
}

function displayReport(markdownText) {
  const placeholder = document.getElementById("reportPlaceholder");
  const content = document.getElementById("reportContent");
  placeholder.classList.add("hidden");
  content.classList.remove("hidden");

  // 가벼운 마크다운 파서 적용
  content.innerHTML = formatMarkdown(markdownText);
  
  // 인쇄 영역에도 반영
  updatePrintArea(markdownText);
}

function formatMarkdown(text) {
  let html = text
    .replace(/^### (.*$)/gim, '<h3 class="text-base font-bold text-slate-800 mt-4 mb-2">$1</h3>')
    .replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold text-indigo-700 mt-6 mb-3 border-b pb-1">$1</h2>')
    .replace(/^# (.*$)/gim, '<h1 class="text-xl font-extrabold text-slate-900 mt-6 mb-4">$1</h1>')
    .replace(/\*\*(.*?)\*\*/gim, '<strong class="font-bold text-slate-900">$1</strong>')
    .replace(/^\* (.*$)/gim, '<li class="ml-4 list-disc text-slate-700">$1</li>')
    .replace(/^- (.*$)/gim, '<li class="ml-4 list-disc text-slate-700">$1</li>')
    .replace(/\n\n/gim, '<p class="mb-3"></p>')
    .replace(/\n/gim, '<br>');
  return html;
}

function updatePrintArea(reportText) {
  const printArea = document.getElementById("printArea");
  if (!printArea) return;

  const averages = calculateQuestionAverages();
  const totalRoster = state.roster.length;
  const completedCount = state.satisfactions.length;
  const completedIds = new Set(state.satisfactions.map(s => s.studentId));
  const missingStudents = state.roster.filter(s => !completedIds.has(s.id));
  const responseRate = totalRoster > 0 ? ((completedCount / totalRoster) * 100).toFixed(1) : 0;

  // 차트 이미지가 있으면 삽입 (인쇄용)
  let barChartImg = "";
  let pieChartImg = "";
  if (barChartInstance) {
    try {
      barChartImg = barChartInstance.toBase64Image();
    } catch (e) {
      console.warn("막대 차트 이미지 변환 실패", e);
    }
  }
  if (pieChartInstance) {
    try {
      pieChartImg = pieChartInstance.toBase64Image();
    } catch (e) {
      console.warn("원형 차트 이미지 변환 실패", e);
    }
  }

  printArea.innerHTML = `
    <div style="font-family: 'Pretendard', sans-serif; color: #1e293b; line-height: 1.6;">
      <div style="border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px;">
        <h1 style="font-size: 22px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0;">진로체험 운영 결과 및 사후 만족도 종합보고서</h1>
        <div style="font-size: 12px; color: #64748b; display: flex; justify-content: space-between;">
          <span>작성일자: ${new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
          <span>진로진학상담부 / 운영총괄</span>
        </div>
      </div>

      <!-- 기본 현황 요약 -->
      <div style="margin-bottom: 20px;">
        <h2 style="font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 8px;">1. 운영 및 참여 현황</h2>
        <table style="width: 100%; font-size: 12px; border-collapse: collapse; border: 1px solid #cbd5e1;">
          <tbody>
            <tr style="background-color: #f8fafc;">
              <th style="border: 1px solid #cbd5e1; padding: 6px 10px; width: 25%; text-align: left;">총 학생수</th>
              <td style="border: 1px solid #cbd5e1; padding: 6px 10px; width: 25%;">${totalRoster}명</td>
              <th style="border: 1px solid #cbd5e1; padding: 6px 10px; width: 25%; text-align: left;">응답 인원 (응답률)</th>
              <td style="border: 1px solid #cbd5e1; padding: 6px 10px; width: 25%; font-weight: 700; color: #2563eb;">${completedCount}명 (${responseRate}%)</td>
            </tr>
            <tr>
              <th style="border: 1px solid #cbd5e1; padding: 6px 10px; background-color: #f8fafc; text-align: left;">미응답(미참여) 인원</th>
              <td style="border: 1px solid #cbd5e1; padding: 6px 10px; color: #dc2626; font-weight: 600;">${missingStudents.length}명</td>
              <th style="border: 1px solid #cbd5e1; padding: 6px 10px; background-color: #f8fafc; text-align: left;">개설 프로그램 수</th>
              <td style="border: 1px solid #cbd5e1; padding: 6px 10px;">${state.programs.length}개 분야</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 5점 척도 문항 결과 -->
      <div style="margin-bottom: 20px;">
        <h2 style="font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 8px;">2. 만족도 조사 5개 문항 결과 (5.0점 만점)</h2>
        <table style="width: 100%; font-size: 12px; border-collapse: collapse; border: 1px solid #cbd5e1;">
          <thead>
            <tr style="background-color: #f1f5f9;">
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: center; width: 45px;">번호</th>
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: left;">설문 문항</th>
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: center; width: 90px;">평가 영역</th>
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: center; width: 80px;">평균 점수</th>
            </tr>
          </thead>
          <tbody>
            ${state.questions.map((q, i) => `
              <tr>
                <td style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: center;">${i+1}</td>
                <td style="border: 1px solid #cbd5e1; padding: 6px 8px;">${q.text}</td>
                <td style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: center; font-weight: 500;">${q.category || '일반'}</td>
                <td style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: center; font-weight: 700; color: #4338ca;">${averages[i]} / 5.0</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      ${barChartImg || pieChartImg ? `
      <!-- 차트 시각화 (막대 및 원형 그래프) -->
      <div style="margin-bottom: 20px; page-break-inside: avoid;">
        <h2 style="font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 8px;">3. 만족도 분석 시각화 그래프</h2>
        <div style="display: flex; gap: 15px; justify-content: center; align-items: center; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px; background: #fff;">
          ${barChartImg ? `
          <div style="flex: 1; text-align: center;">
            <div style="font-size: 11px; font-weight: 600; color: #475569; margin-bottom: 4px;">[문항별 평균 점수]</div>
            <img src="${barChartImg}" style="max-height: 180px; width: 100%; object-fit: contain;" />
          </div>
          ` : ''}
          ${pieChartImg ? `
          <div style="flex: 1; text-align: center;">
            <div style="font-size: 11px; font-weight: 600; color: #475569; margin-bottom: 4px;">[만족도 점수 분포 (원형)]</div>
            <img src="${pieChartImg}" style="max-height: 180px; width: 100%; object-fit: contain;" />
          </div>
          ` : ''}
        </div>
      </div>
      ` : ''}

      <!-- AI 종합 보고서 내용 -->
      <div style="margin-top: 20px; page-break-before: auto;">
        <h2 style="font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 8px;">4. 종합 분석 및 운영 제언 (AI 분석 결과)</h2>
        <div style="font-size: 11.5px; line-height: 1.7; color: #334155; border: 1px solid #e2e8f0; background: #fafafa; padding: 14px 18px; border-radius: 6px;">
          ${formatMarkdown(reportText || "보고서 내용이 생성되지 않았습니다.")}
        </div>
      </div>
    </div>
  `;
}

function printReport() {
  const content = document.getElementById("reportContent");
  const reportText = content ? content.innerText || content.textContent : "";
  
  if (!reportText || content.classList.contains("hidden")) {
    // 보고서가 아직 생성되지 않은 상태여도 기본 통계 표를 인쇄할 수 있도록 처리하거나 안내
    if (confirm("AI 결과보고서가 아직 생성되지 않았습니다. 현재 수집된 설문 통계 요약표만 인쇄하시겠습니까?\n(AI 보고서를 포함하려면 '취소' 후 [AI 결과보고서 작성]을 먼저 눌러주세요.)")) {
      updatePrintArea("AI 결과보고서가 아직 작성되지 않았습니다. 상단 통계 수치를 참조하시기 바랍니다.");
    } else {
      return;
    }
  } else {
    // 최신 상태로 printArea 갱신
    updatePrintArea(reportText);
  }

  // printArea 표시 후 인쇄창 호출
  const printArea = document.getElementById("printArea");
  if (printArea) {
    printArea.classList.remove("hidden");
  }

  setTimeout(() => {
    window.print();
    // 인쇄창 닫힌 후 다시 hidden 처리
    setTimeout(() => {
      if (printArea) {
        printArea.classList.add("hidden");
      }
    }, 500);
  }, 100);
}

// ==========================================
// 4단계: 설정 및 명렬표 관리
// ==========================================
function saveApiKey() {
  const key = document.getElementById("geminiApiKey").value.trim();
  state.geminiApiKey = key;
  localStorage.setItem("career_gemini_key", key);
  alert("Gemini API 키가 브라우저에 안전하게 저장되었습니다.");
}

function renderQuestionEditInputs() {
  const container = document.getElementById("questionEditList");
  if (!container) return;

  container.innerHTML = state.questions.map((q, idx) => `
    <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
      <div class="md:col-span-1 flex items-center gap-2">
        <span class="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">문항 ${idx+1}</span>
        <input type="text" id="edit_cat_${q.id}" value="${q.category || ''}" placeholder="영역명(예: 전문성)" class="w-full text-xs p-1.5 rounded border border-slate-300 focus:outline-none">
      </div>
      <div class="md:col-span-3">
        <input type="text" id="edit_text_${q.id}" value="${q.text}" class="w-full text-xs p-1.5 rounded border border-slate-300 focus:outline-none">
      </div>
    </div>
  `).join("");
}

function saveCustomQuestions() {
  state.questions = state.questions.map(q => {
    const textInput = document.getElementById(`edit_text_${q.id}`);
    const catInput = document.getElementById(`edit_cat_${q.id}`);
    return {
      id: q.id,
      text: textInput ? textInput.value.trim() : q.text,
      category: catInput ? catInput.value.trim() : q.category
    };
  });
  localStorage.setItem("career_questions", JSON.stringify(state.questions));
  renderSurveyQuestions();
  refreshDashboard();
  alert("만족도 조사 5개 문항이 저장되었습니다.");
}

function resetDefaultQuestions() {
  if (confirm("문항을 기본 문항으로 복원하시겠습니까?")) {
    state.questions = [...DEFAULT_QUESTIONS];
    localStorage.setItem("career_questions", JSON.stringify(state.questions));
    renderQuestionEditInputs();
    renderSurveyQuestions();
    refreshDashboard();
    alert("기본 문항으로 복원되었습니다.");
  }
}

function renderProgramListTextarea() {
  const txt = document.getElementById("programListText");
  if (txt) txt.value = state.programs.join("\n");
}

function saveProgramList() {
  const txt = document.getElementById("programListText").value.trim();
  if (!txt) {
    alert("하나 이상의 사전 희망조사 항목(프로그램)을 입력해주세요.");
    return;
  }
  state.programs = txt.split("\n").map(p => p.trim()).filter(Boolean);
  localStorage.setItem("career_programs", JSON.stringify(state.programs));
  renderPreferencePrograms();
  renderSatisfactionPrograms();
  alert(`총 ${state.programs.length}개의 사전 희망조사 항목이 저장되어 학생 화면에 즉시 반영되었습니다.`);
}

function resetDefaultPrograms() {
  if (confirm("사전 희망조사 항목을 기본 5개 프로그램으로 복원하시겠습니까?")) {
    state.programs = [...DEFAULT_PROGRAMS];
    localStorage.setItem("career_programs", JSON.stringify(state.programs));
    renderProgramListTextarea();
    renderPreferencePrograms();
    renderSatisfactionPrograms();
    alert("기본 프로그램 항목으로 복원되었습니다.");
  }
}

function renderRosterTextarea() {
  const txt = document.getElementById("rosterInput");
  if (txt) {
    txt.value = state.roster.map(r => `${r.id}, ${r.name}`).join("\n");
  }
}

function parseRosterText(raw) {
  return raw.split("\n")
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      // 쉼표 또는 탭으로 분리
      let parts = line.split(/[,\t]+/).map(s => s.trim());
      
      // 엑셀 헤더 행 무시
      if (parts[0] === "학년" || parts[0] === "학번" || parts[1] === "반") {
        return null;
      }

      // 형식 1: 학년,반,번호,성명,비고 (예: 3, 1, 1, 홍길동)
      if (parts.length >= 4 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
        const grade = parts[0];
        const classNum = parts[1].padStart(2, '0');
        const studentNum = parts[2].padStart(2, '0');
        const studentId = `${grade}${classNum}${studentNum}`;
        const name = parts[3];
        return { id: studentId, name: name };
      }

      // 형식 2: 학번, 이름 (예: 30101, 홍길동)
      if (parts.length >= 2) {
        return {
          id: parts[0],
          name: parts.slice(1).filter(Boolean).join(" ")
        };
      }

      // 형식 3: 공백 구분
      const spaceParts = line.split(/\s+/);
      if (spaceParts.length >= 2) {
        return {
          id: spaceParts[0],
          name: spaceParts.slice(1).join(" ")
        };
      }

      return null;
    })
    .filter(item => item && item.id.length > 0);
}

function saveRoster() {
  const raw = document.getElementById("rosterInput").value.trim();
  if (!raw) {
    alert("명렬표 데이터를 입력해주세요.");
    return;
  }
  state.roster = parseRosterText(raw);
  localStorage.setItem("career_roster", JSON.stringify(state.roster));
  refreshDashboard();
  alert(`총 ${state.roster.length}명의 학생 명렬표가 등록되었습니다.`);
}

function loadSampleRoster() {
  document.getElementById("rosterInput").value = SAMPLE_ROSTER;
  saveRoster();
}

function clearAllData() {
  if (confirm("모든 응답 및 입력 데이터를 초기화하시겠습니까? (복구할 수 없습니다)")) {
    localStorage.removeItem("career_preferences");
    localStorage.removeItem("career_satisfactions");
    state.preferences = [];
    state.satisfactions = [];
    refreshDashboard();
    alert("모든 데이터가 초기화되었습니다.");
  }
}
