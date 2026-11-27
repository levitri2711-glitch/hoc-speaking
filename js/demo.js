// Chế độ Demo toàn ứng dụng 100% trên trình duyệt: không gửi mạng, không gọi máy chủ hay Gemini API, 0 đồng, dùng dữ liệu mẫu tự soạn.
(function (root) {
  const ROLE_KEY = 'hs.demo';
  const ROLE_LABEL = { owner: 'Owner (Demo)', learner: 'Học viên (Demo)', viewer: 'Viewer (Demo)' };
  const CRIT = ['FC', 'LR', 'GRA', 'P'];
  const VIEWER_BLOCK = ['submitAttempt', 'gradeAttempt', 'practiceSet', 'followUps', 'testFollowUps', 'deleteAttempt', 'startTest', 'finishTest', 'abandonTest', 'addQuestions', 'updateQuestion', 'classifyQuestions', 'genVocabQuestions', 'vocabDecks', 'vocabWords', 'vocabDue'];
  const EDITOR_ONLY = ['reviewQueue', 'reviewAttempt', 'calibrationStats', 'listUsers', 'inviteUsers', 'setRole', 'auditLog'];
  const OWNER_ONLY_CFG = ['notify_editors_on_access', 'invite_only', 'ai_enabled', 'ai_model', 'ai_model_fallback', 'ai_thinking', 'system_daily_cap', 'vocab_spreadsheet_id', 'daily_quota_editor', 'audio_retention_days'];

  function err(code, msg) { const e = new Error(msg); e.code = code; return e; }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function overallBand(bands) {
    const vals = CRIT.map((c) => Number(bands[c]));
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const f = Math.floor(avg), fr = avg - f;
    return fr < 0.25 ? f : fr < 0.75 ? f + 0.5 : f + 1;
  }
  function getStorage() { try { return root.sessionStorage; } catch (e) { return null; } }
  function currentRole() {
    const st = getStorage();
    const r = st && st.getItem(ROLE_KEY);
    return (r === 'owner' || r === 'learner' || r === 'viewer') ? r : 'owner';
  }
  function setRoleStorage(r) {
    const st = getStorage();
    if (st) try { st.setItem(ROLE_KEY, r); } catch (e) { /* bỏ qua */ }
  }

  let state = null;
  let audioStore = new Map();

  function initialState() {
    const now = Date.now();
    const iso = (dMs) => new Date(now - (dMs || 0)).toISOString();
    const questions = [
      { id: 'd_p1_1', part: 1, topic: 'Daily Routine', text: 'What do you usually do to relax in the evening?', quarters: '2026Q1,2026Q2', p2_id: '', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'After a demanding day of studying, I usually unwind by putting on some acoustic music or taking a brisk walk around my neighborhood, as it helps me clear my head.', source: 'demo' }] },
      { id: 'd_p1_2', part: 1, topic: 'Daily Routine', text: 'Do you prefer spending your mornings alone or with family?', quarters: '2026Q1,2026Q2', p2_id: '', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'On weekdays I enjoy quiet mornings by myself so I can plan my tasks calmly, though on weekends having breakfast with my family is much nicer.', source: 'demo' }] },
      { id: 'd_p1_3', part: 1, topic: 'Daily Routine', text: 'Has your daily routine changed much over the past few years?', quarters: '2026Q2,2026Q3', p2_id: '', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'Quite a bit, actually. Since starting university, my schedule has become much more flexible, which means I often study late at night instead of waking up at dawn.', source: 'demo' }] },
      { id: 'd_p1_4', part: 1, topic: 'Hometown & Living Area', text: 'What do you like most about the area where you live?', quarters: '2026Q2,2026Q3', p2_id: '', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'What stands out most is the convenience. There are plenty of affordable eateries and a small park within walking distance where people exercise every afternoon.', source: 'demo' }] },
      { id: 'd_p1_5', part: 1, topic: 'Hometown & Living Area', text: 'Have there been any major changes in your neighborhood recently?', quarters: '2026Q2,2026Q3', p2_id: '', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'Yes, several old shops were renovated into modern coffee houses, and the main road was widened, which has made commuting noticeably smoother.', source: 'demo' }] },
      { id: 'd_p1_6', part: 1, topic: 'Hometown & Living Area', text: 'Is public transport convenient in your city?', quarters: '2026Q1,2026Q3', p2_id: '', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'It is improving steadily with new electric buses and metro lines, though during rush hour motorbikes are still faster for short trips.', source: 'demo' }] },
      { id: 'd_p1_7', part: 1, topic: 'Technology & Study', text: 'What digital tool do you find most helpful for studying?', quarters: '2026Q1,2026Q3', p2_id: '', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'Probably spaced-repetition flashcard apps on my phone, because they let me review vocabulary in short five-minute bursts while waiting for the bus.', source: 'demo' }] },
      { id: 'd_p1_8', part: 1, topic: 'Technology & Study', text: 'Do you prefer reading printed books or reading on a screen?', quarters: '2026Q2,2026Q3', p2_id: '', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'For deep reading, nothing beats a physical book because I can jot down notes in the margins without getting distracted by notifications.', source: 'demo' }] },
      { id: 'd_p1_9', part: 1, topic: 'Technology & Study', text: 'Do you think people rely too much on smartphones nowadays?', quarters: '2026Q1,2026Q2', p2_id: '', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'To some extent, yes. While smartphones make navigation and communication effortless, many people struggle to stay focused without checking their screen.', source: 'demo' }] },
      { id: 'd_p2_1', part: 2, topic: 'A Practical Skill', text: 'Describe a practical skill you learned outside school.', quarters: '2026Q1,2026Q2', p2_id: '', p3_label: 'Practical Skills', p3_topic: 'Practical Skills & Learning', owner_email: '', target_words: '[]', needs_review: false, cue_points: ['what the skill is', 'how you learned it', 'how often you use it', 'and explain why it is useful to you'], followup: false, samples: [{ text: "I'd like to talk about home cooking, which is arguably the most practical skill I picked up outside school. When I moved into a shared flat, my sister taught me how to plan simple meals over video calls...", source: 'demo' }] },
      { id: 'd_p2_2', part: 2, topic: 'A Quiet Place', text: 'Describe a quiet place where you enjoy spending time.', quarters: '2026Q2,2026Q3', p2_id: '', p3_label: 'Quiet Spaces', p3_topic: 'Quiet Spaces & Modern Life', owner_email: '', target_words: '[]', needs_review: false, cue_points: ['where it is', 'how you found out about it', 'what you usually do there', 'and explain why you like this place'], followup: false, samples: [{ text: 'One peaceful spot I regularly visit is a small reading room on the third floor of our municipal library, overlooking an old courtyard filled with trees...', source: 'demo' }] },
      { id: 'd_p3_1', part: 3, topic: 'Practical Skills & Learning', text: 'Why are practical life skills sometimes overlooked in formal education?', quarters: '2026Q1,2026Q2', p2_id: 'd_p2_1', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'Mainly because school curricula are heavily exam-driven, leaving teachers with little time to cover hands-on skills like personal budgeting or basic cooking.', source: 'demo' }] },
      { id: 'd_p3_2', part: 3, topic: 'Practical Skills & Learning', text: 'Should schools teach students how to manage personal finances?', quarters: '2026Q1,2026Q2', p2_id: 'd_p2_1', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'Definitely. Learning how to budget, avoid unnecessary debt, and compare costs early prepares teenagers far better for independent adulthood.', source: 'demo' }] },
      { id: 'd_p3_3', part: 3, topic: 'Practical Skills & Learning', text: 'How has online video changed the way people pick up new skills?', quarters: '2026Q2,2026Q3', p2_id: 'd_p2_1', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'Step-by-step tutorials allow learners to pause, replay tricky techniques, and learn at their own pace without paying for expensive workshops.', source: 'demo' }] },
      { id: 'd_p3_4', part: 3, topic: 'Quiet Spaces & Modern Life', text: 'Why is it becoming harder to find quiet places in big cities?', quarters: '2026Q2,2026Q3', p2_id: 'd_p2_2', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'Rapid urbanization, dense traffic, and non-stop construction mean ambient noise is almost unavoidable in fast-growing neighborhoods.', source: 'demo' }] },
      { id: 'd_p3_5', part: 3, topic: 'Quiet Spaces & Modern Life', text: 'How do quiet environments affect people’s concentration and well-being?', quarters: '2026Q2,2026Q3', p2_id: 'd_p2_2', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'Silence lowers mental fatigue and gives the brain room to process complex ideas, which is why parks and libraries remain essential.', source: 'demo' }] },
      { id: 'd_p3_6', part: 3, topic: 'Quiet Spaces & Modern Life', text: 'What can city planners do to reduce urban noise pollution?', quarters: '2026Q2,2026Q3', p2_id: 'd_p2_2', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: false, cue_points: [], followup: false, samples: [{ text: 'Expanding pedestrian zones, planting dense tree buffers along main roads, and encouraging electric public transit can cut noise dramatically.', source: 'demo' }] },
      { id: 'd_v_1', part: 1, topic: 'Từ vựng – Urban Life', text: 'Do you think your city encourages a sustainable lifestyle?', quarters: '', p2_id: '', p3_label: '', p3_topic: '', owner_email: 'demo@hocspeaking.local', target_words: '["sustainable","commute"]', needs_review: false, cue_points: [], followup: false, samples: [] },
      { id: 'd_nr_1', part: 1, topic: 'Travel & Transport', text: 'Do people in your city prefer buses or motorbikes? (mẫu chờ rà OCR)', quarters: '2026Q2', p2_id: '', p3_label: '', p3_topic: '', owner_email: '', target_words: '[]', needs_review: true, cue_points: [], followup: false, samples: [] },
      { id: 'fu_demo_a2_0', part: 3, topic: 'A Practical Skill', text: 'You mentioned burning rice twice at the start — what was the first dish you cooked well?', quarters: '', p2_id: 'd_p2_1', p3_label: '', p3_topic: '', owner_email: 'demo@hocspeaking.local', target_words: '[]', needs_review: false, cue_points: [], followup: true, samples: [] },
      { id: 'fu_demo_a2_1', part: 3, topic: 'A Practical Skill', text: 'Do you still call your sister for recipes, or experiment on your own now?', quarters: '', p2_id: 'd_p2_1', p3_label: '', p3_topic: '', owner_email: 'demo@hocspeaking.local', target_words: '[]', needs_review: false, cue_points: [], followup: true, samples: [] },
    ];

    const attempts = [
      {
        attempt_id: 'demo_a1', email: 'demo@hocspeaking.local', question_id: 'd_p1_1', question_text: questions[0].text,
        test_id: '', part: 1, mode: 'practice', status: 'done', duration_s: 28, created_at: iso(3600 * 1000 * 5), graded_at: iso(3600 * 1000 * 5),
        bands: { FC: 6.5, LR: 6.5, GRA: 6.0, P: 6.5 }, overall: 6.5, reviewed: false, reviewed_by: '', reviewed_at: '', review: null, has_audio: false, target_words: [],
        result: {
          status: 'ok',
          summary: 'Mẫu tham khảo: câu trả lời đi thẳng trọng tâm, đủ ý và mạch lạc; cần sửa lỗi tính từ -ed/-ing và chia động từ sau which.',
          transcript: 'Well, uh, after a long day of studying, I usually listen to soft music or go for a short walk around my neighborhood [pause 2s] because it really helps me feel relax. Sometimes I also cook a quick dinner with my roommate, you know, and we talk about our day, which make me less stressful.',
          metrics: { duration_sec: 28, words: 56, wpm: 120, long_pauses: 1, fillers: 2, self_corrections: 1 },
          criteria: {
            FC: { band: 6.5, evidence: ['after a long day of studying, I usually listen to soft music', 'around my neighborhood [pause 2s] because it really helps me'], descriptor: 'Sẵn lòng nói dài và phát triển lý do rõ ràng; thỉnh thoảng ngập ngừng hoặc chêm từ đệm (uh, you know).', holding_back: 'Còn 1 khoảng ngừng 2 giây trước khi giải thích nguyên nhân.', to_next_band: 'Dùng cụm chuyển ý tự nhiên (what helps me most is…) để liền mạch hơn.' },
            LR: { band: 6.5, evidence: ['listen to soft music or go for a short walk', 'helps me feel relax… less stressful'], descriptor: 'Đủ vốn từ về thói quen buổi tối, đôi chỗ dùng sai hình thái từ.', holding_back: 'Chưa có nhiều collocation tự nhiên cho chủ đề thư giãn.', to_next_band: 'Thêm cụm ít gặp hơn như unwind, recharge my batteries.' },
            GRA: { band: 6.0, evidence: ['helps me feel relax', 'which make me less stressful'], descriptor: 'Kết hợp câu đơn và mệnh đề quan hệ không xác định (which…), còn lỗi chia động từ.', holding_back: 'Lỗi chia số ít sau which và dùng nhầm tính từ.', to_next_band: 'Kiểm soát chắc hoà hợp chủ-vị với mệnh đề which.' },
            P: { band: 6.5, evidence: ['neighborhood', 'relaxed / stressed'], descriptor: 'Dễ hiểu xuyên suốt, có phân cụm ý nhưng âm cuối đôi lúc bị lướt.', holding_back: 'Âm cuối /t/, /d/ chưa bật đều khi nói nhanh.', to_next_band: 'Bật rõ âm cuối -ed và giữ đúng trọng âm từ 3 âm tiết.' },
          },
          errors: [
            { quote: 'feel relax', type: 'grammar', fix: 'feel relaxed', explain: 'Dùng tính từ đuôi -ed (relaxed) để diễn tả cảm xúc của người nói.' },
            { quote: 'which make me less stressful', type: 'grammar', fix: 'which makes me feel less stressed', explain: 'Mệnh đề which thay cả vế trước chia động từ số ít (makes); người cảm thấy căng thẳng dùng stressed.' },
          ],
          pronunciation: {
            prosody: 'Ngữ điệu lên xuống tự nhiên khi liệt kê; nên ngắt nhẹ sau dấu phẩy thay vì dừng lâu giữa cụm.',
            words: [
              { word: 'relaxed', ipa: '/rɪˈlækst/', issue: 'final_sound', heard: 'ri-lắc', tip: 'Khép nhẹ bằng cụm âm cuối /kst/.' },
              { word: 'neighborhood', ipa: '/ˈneɪbəhʊd/', issue: 'word_stress', heard: 'nây-bơ-hút', tip: 'Nhấn mạnh âm tiết đầu /ˈneɪ/.' },
              { word: 'stressed', ipa: '/strest/', issue: 'final_sound', heard: 'xtrét', tip: 'Bật dứt khoát âm /t/ ở cuối từ.' },
            ],
          },
          next_steps: ['Phân biệt tính từ -ed (cảm xúc) và -ing (tính chất).', 'Nhớ quy tắc …, which + động từ số ít.', 'Bổ sung 2–3 collocation thư giãn buổi tối.'],
          model_answer: 'After a demanding day of studying, I usually unwind by putting on some acoustic music or taking a brisk walk around my neighborhood, as it helps me clear my head. On top of that, I sometimes whip up a quick dinner with my roommate and catch up on our day, which instantly makes me feel less stressed.',
          upgrades: [
            { from: 'a long day of studying', to: 'a demanding day of studying', why: 'Collocation tự nhiên' },
            { from: 'helps me feel relax', to: 'helps me clear my head / unwind', why: 'Tự nhiên như văn nói bản xứ' },
            { from: 'cook a quick dinner', to: 'whip up a quick dinner', why: 'Cụm động từ giàu sắc thái' },
          ],
          ideas: ['Nêu ngắn cảm giác trước và sau khi đi dạo.', 'Thêm 1 ví dụ món hay nấu cùng bạn.'],
        },
      },
      {
        attempt_id: 'demo_a2', email: 'demo@hocspeaking.local', question_id: 'd_p2_1', question_text: questions[9].text,
        test_id: '', part: 2, mode: 'practice', status: 'done', duration_s: 86, created_at: iso(86400000 * 2), graded_at: iso(86400000 * 2),
        bands: { FC: 6.5, LR: 6.5, GRA: 6.0, P: 6.0 }, overall: 6.5, reviewed: true, reviewed_by: 'teacher@demo.local', reviewed_at: iso(86400000 * 2),
        review: { bands: { FC: 6.5, LR: 6.5, GRA: 6.0, P: 6.0 }, overall: 6.5, ai_bands: { FC: 6.5, LR: 6.0, GRA: 6.0, P: 6.0 }, ai_overall: 6.0, comment: 'Cách kể mạch lạc, cụm "budgeting my weekly groceries" rất tự nhiên nên nâng LR lên 6.5; chú ý chia động từ đều hơn.' },
        has_audio: false, target_words: [],
        result: {
          status: 'ok',
          summary: 'Bài Part 2 mẫu (đã có Giáo viên duyệt nâng LR lên 6.5): bám đủ 4 ý cue card, câu chuyện thật; cần sửa 3 lỗi ngữ pháp cơ bản.',
          transcript: "I'd like to talk about cooking, which is a super practical skill I learned outside school. When I first moved into a shared apartment near my university, um, I used to spend too much money for eating out every single day. [pause 2s] So my older sister taught me how to plan simple meals and learn how to cooking basic Vietnamese dishes over video calls. At first I burned rice twice and forgot to turn down the heat, you know, I got frustrated easily. However, after practicing almost every evening for two months, I got much faster at prepping ingredients and budgeting my weekly groceries. [pause 2s] Now I cook at least five nights a week, and it save me a lot of time as well as money.",
          metrics: { duration_sec: 86, words: 136, wpm: 95, long_pauses: 2, fillers: 2, self_corrections: 1 },
          criteria: {
            FC: { band: 6.5, evidence: ["I'd like to talk about cooking", 'However, after practicing almost every evening'], descriptor: 'Duy trì bài nói dài theo trình tự thời gian với từ nối hợp lý.', holding_back: 'Có 2 khoảng ngừng dài và từ đệm.', to_next_band: 'Chuyển đoạn mượt hơn giữa phần kể quá khứ và kết quả.' },
            LR: { band: 6.0, evidence: ['prepping ingredients and budgeting my weekly groceries', 'spend too much money for eating out'], descriptor: 'Đủ vốn từ về nấu ăn và chi tiêu hằng ngày.', holding_back: 'AI chấm 6.0 do lỗi giới từ spend money for.', to_next_band: 'Dùng đúng spend money on + V-ing.' },
            GRA: { band: 6.0, evidence: ['learn how to cooking', 'it save me a lot of time'], descriptor: 'Dùng được used to và mệnh đề quan hệ, còn lỗi chia động từ.', holding_back: 'Sai dạng động từ sau how to và thiếu -s ngôi 3 số ít.', to_next_band: 'Rà soát ngay to + V nguyên mẫu và chủ ngữ số ít.' },
            P: { band: 6.0, evidence: ['moved / burned / practiced', 'ingredients'], descriptor: 'Dễ hiểu chung, đuôi -ed và trọng âm từ dài chưa đều.', holding_back: 'Thỉnh thoảng nuốt âm cuối -ed.', to_next_band: 'Bật rõ đuôi -ed và nhấn đúng trọng âm.' },
          },
          errors: [
            { quote: 'spend too much money for eating out', type: 'collocation', fix: 'spend too much money on eating out', explain: 'Cụm chuẩn là spend money on + N/V-ing.' },
            { quote: 'learn how to cooking', type: 'grammar', fix: 'learn how to cook', explain: 'Sau how to dùng động từ nguyên mẫu.' },
            { quote: 'it save me a lot of time', type: 'grammar', fix: 'it saves me a lot of time', explain: 'Chủ ngữ it ở hiện tại đơn phải chia saves.' },
          ],
          pronunciation: {
            prosody: 'Nhịp kể tự nhiên, nhấn tốt ở At first / However.',
            words: [
              { word: 'ingredients', ipa: '/ɪnˈɡriːdiənts/', issue: 'word_stress', heard: 'in-gờ-ri-đi-ần', tip: 'Trọng âm rơi vào âm tiết 2 /ˈɡriː/.' },
              { word: 'groceries', ipa: '/ˈɡrəʊsəriz/', issue: 'vowel', heard: 'gờ-rốt-sơ-ri', tip: 'Âm đầu /əʊ/ và đuôi số nhiều /z/.' },
            ],
          },
          next_steps: ['Nhớ cấu trúc spend money on + V-ing.', 'Bật âm /s/ cuối động từ số ít.', 'Ghi chú nhanh 4 gạch đầu dòng trong 1 phút chuẩn bị.'],
          model_answer: "I'd like to talk about home cooking, which is arguably the most practical skill I picked up outside school. When I first moved into a shared flat near campus, I used to spend far too much money on eating out every day. Eventually, my older sister taught me how to plan simple menus and cook basic Vietnamese dishes over video calls. Although I burned rice twice at the start, practicing every evening helped me become much quicker at prepping ingredients and budgeting my weekly groceries. Now I cook five nights a week, which saves me both time and money.",
          upgrades: [
            { from: 'super practical skill I learned', to: 'arguably the most practical skill I picked up', why: 'Mở đầu tự nhiên và học thuật hơn' },
            { from: 'spend too much money for eating out', to: 'spend far too much money on eating out', why: 'Đúng giới từ on' },
          ],
          ideas: ['Kể thêm 1 món đặc biệt nhất bạn nấu thành công.'],
          follow_ups: ['You mentioned burning rice twice at the start — what was the first dish you cooked well?', 'Do you still call your sister for recipes, or experiment on your own now?'],
        },
      },
      {
        attempt_id: 'demo_a3', email: 'hocvien1@demo.local', question_id: 'd_p1_4', question_text: questions[3].text,
        test_id: '', part: 1, mode: 'practice', status: 'done', duration_s: 24, created_at: iso(3600 * 1000 * 2), graded_at: iso(3600 * 1000 * 2),
        bands: { FC: 6.0, LR: 6.0, GRA: 6.0, P: 6.0 }, overall: 6.0, reviewed: false, reviewed_by: '', reviewed_at: '', review: null, has_audio: false, target_words: [],
        result: {
          status: 'ok',
          summary: 'Bài học viên mẫu đang chờ giáo viên duyệt (trong tab Giáo viên): trả lời rõ ý, độ dài vừa phải.',
          transcript: 'I like my neighborhood because it is very convenience and quiet. There is a small park near my house where I often jogging in the afternoon.',
          metrics: { duration_sec: 24, words: 27, wpm: 68, long_pauses: 1, fillers: 0, self_corrections: 0 },
          criteria: {
            FC: { band: 6.0, evidence: ['I like my neighborhood because it is very convenience'], descriptor: 'Nói được ý chính, độ dài hơi ngắn.', holding_back: 'Chưa mở rộng thêm ví dụ.', to_next_band: 'Thêm 1–2 câu ví dụ cụ thể.' },
            LR: { band: 6.0, evidence: ['very convenience'], descriptor: 'Đủ từ cơ bản, nhầm danh từ với tính từ.', holding_back: 'Dùng convenience thay cho convenient.', to_next_band: 'Kiểm tra loại từ trước khi nói.' },
            GRA: { band: 6.0, evidence: ['where I often jogging'], descriptor: 'Dùng được mệnh đề where, thiếu động từ chia thì.', holding_back: 'Dùng V-ing thay cho V chia thì.', to_next_band: 'Chia động từ go jogging.' },
            P: { band: 6.0, evidence: ['convenient / neighborhood'], descriptor: 'Nhìn chung dễ hiểu.', holding_back: 'Âm cuối chưa rõ.', to_next_band: 'Phát âm rõ phụ âm cuối.' },
          },
          errors: [
            { quote: 'very convenience', type: 'grammar', fix: 'very convenient', explain: 'Sau be + very dùng tính từ convenient.' },
            { quote: 'where I often jogging', type: 'grammar', fix: 'where I often go jogging', explain: 'Thiếu động từ chính sau chủ ngữ I.' },
          ],
          pronunciation: { prosody: 'Nhịp vừa phải, ngắt câu rõ.', words: [{ word: 'convenient', ipa: '/kənˈviːniənt/', issue: 'word_stress', heard: 'con-vi-nần', tip: 'Nhấn âm tiết hai /ˈviː/.' }] },
          next_steps: ['Phân biệt danh từ convenience và tính từ convenient.', 'Mở rộng Part 1 thành 3–4 câu.'],
          model_answer: 'What I appreciate most about my neighborhood is how convenient and peaceful it feels. There is a leafy park just around the corner where I usually go jogging in the late afternoon.',
          upgrades: [{ from: 'very convenience', to: 'how convenient and peaceful it feels', why: 'Đúng loại từ và tự nhiên hơn' }],
          ideas: ['Kể thêm quán ăn hoặc cửa hàng tiện lợi gần nhà.'],
        },
      },
    ];

    const tests = [
      {
        test_id: 'demo_t1', email: 'demo@hocspeaking.local', status: 'graded', created_at: iso(86400000 * 3), submitted_at: iso(86400000 * 3), graded_at: iso(86400000 * 3), error: '',
        plan: { quarter: '2026Q2', part1: ['d_p1_1', 'd_p1_4', 'd_p1_7'], part2: 'd_p2_1', part3: ['d_p3_1', 'd_p3_2'] },
        bands: { FC: 7, LR: 6, GRA: 6, P: 7 }, overall: 6.5,
        result: {
          status: 'ok',
          summary: 'Bài thi thử mẫu đã chấm tổng cuối bài (band nguyên từng tiêu chí như phòng thi thật: FC 7 · LR 6 · GRA 6 · P 7 → Overall 6.5).',
          criteria: {
            FC: { band: 7, evidence: ['Duy trì bài nói Part 2 và Part 3 trôi chảy, phát triển ý có chiều sâu.'], descriptor: 'Nói dài không gắng sức; đôi lúc ngập ngừng để tìm từ.', holding_back: 'Còn vài khoảng ngừng khi chuyển sang câu trừu tượng Part 3.', to_next_band: 'Giảm từ đệm và mở rộng lập luận đa chiều ở Part 3.' },
            LR: { band: 6, evidence: ['Đủ từ bàn cả chủ đề quen và xã hội, đôi chỗ dùng giới từ chưa chuẩn.'], descriptor: 'Diễn đạt rõ ý, diễn đạt lại thường thành công.', holding_back: 'Ít thành ngữ và collocation ít gặp ở Part 3.', to_next_band: 'Bổ sung cụm từ học thuật tự nhiên cho Part 3.' },
            GRA: { band: 6, evidence: ['Kết hợp câu đơn và phức nhưng vẫn còn lỗi chia động từ số ít.'], descriptor: 'Lỗi câu phức xuất hiện nhưng ít gây khó hiểu.', holding_back: 'Còn lỗi thì và hoà hợp chủ-vị.', to_next_band: 'Tăng tỉ lệ câu phức không lỗi (điều kiện, nhượng bộ, bị động).' },
            P: { band: 7, evidence: ['Phát âm rõ ràng, phân cụm tự nhiên xuyên suốt 3 phần thi.'], descriptor: 'Dễ hiểu, có ngữ điệu và nhấn trọng âm câu tốt.', holding_back: 'Đôi lúc lướt âm cuối -ed ở tốc độ nhanh.', to_next_band: 'Giữ độ ổn định âm cuối và nối âm tự nhiên.' },
          },
          answers: [
            { index: 0, transcript: '(Mẫu câu 1 — Part 1) After studying, I usually listen to acoustic music or walk around my neighborhood.', comment: 'Trả lời trực diện, tự nhiên.', key_errors: ['feel relax → feel relaxed'] },
            { index: 1, transcript: '(Mẫu câu 2 — Part 1) My neighborhood is quiet with a small park nearby.', comment: 'Rõ ý, có thể thêm 1 ví dụ ngắn.', key_errors: [] },
            { index: 2, transcript: '(Mẫu câu 3 — Part 1) I use flashcard apps every day on the bus.', comment: 'Ý hay, mạch lạc.', key_errors: [] },
            { index: 3, transcript: '(Mẫu Part 2) I learned home cooking from my sister over video calls after moving out...', comment: 'Đủ 4 gợi ý cue card, câu chuyện sinh động.', key_errors: ['spend money for → spend money on', 'it save → it saves'] },
            { index: 4, transcript: '(Mẫu câu 5 — Part 3) Schools focus heavily on exams, so practical skills get less time.', comment: 'Biết nêu nguyên nhân tổng quát tốt.', key_errors: [] },
            { index: 5, transcript: '(Mẫu câu 6 — Part 3) Teaching personal finance early helps teenagers avoid debt later.', comment: 'Lập luận hợp lý, rõ quan điểm.', key_errors: [] },
          ],
          strengths: ['Trả lời có cấu trúc rõ ràng ở cả 3 phần thi.', 'Phát âm dễ nghe, nhịp nói tự tin và tự nhiên.'],
          next_steps: ['Rà soát lỗi chia động từ số ít và dạng từ sau giới từ.', 'Đào sâu ví dụ xã hội ở Part 3 (nêu góc nhìn đối lập).', 'Giữ âm cuối -ed rõ đều trong bài nói dài Part 2.'],
        },
      },
    ];

    return {
      targetBand: '6.5',
      prefs: { voice: '', rate: '0.95', accent: '' },
      usedToday: 2,
      questions,
      attempts,
      tests,
      calibration: [{ id: 'cal_demo_1', attempt_id: 'demo_a2', part: 2, ai_bands: { FC: 6.5, LR: 6.0, GRA: 6.0, P: 6.0 }, teacher_bands: { FC: 6.5, LR: 6.5, GRA: 6.0, P: 6.0 }, reason: 'Collocation tốt', by: 'teacher@demo.local', at: iso(86400000 * 2) }],
      users: [
        { email: 'demo@hocspeaking.local', role: 'owner', role_label: 'Owner', status: 'active', created_at: iso(86400000 * 14), approved_by: 'system' },
        { email: 'teacher@demo.local', role: 'editor', role_label: 'Editor', status: 'active', created_at: iso(86400000 * 10), approved_by: 'demo@hocspeaking.local' },
        { email: 'hocvien1@demo.local', role: 'learner', role_label: 'Học viên', status: 'active', created_at: iso(86400000 * 7), approved_by: 'demo@hocspeaking.local' },
        { email: 'khach@demo.local', role: 'viewer', role_label: 'Viewer', status: 'active', created_at: iso(86400000 * 5), approved_by: 'demo@hocspeaking.local' },
      ],
      requests: [
        { id: 'ar_demo_1', requester: 'hocvien.moi@demo.local', note: 'Học viên lớp IELTS 6.5 tối thứ 3', status: 'pending', created_at: iso(3600000 * 4) },
      ],
      config: {
        default_target_band: '6.5', notify_editors_on_access: 'false', maintenance: 'false', invite_only: 'false',
        ai_enabled: 'true', ai_model: 'gemini-3.5-flash', ai_model_fallback: 'gemini-3.5-flash-lite', ai_thinking: 'low',
        daily_quota_learner: '30', daily_quota_editor: '100', system_daily_cap: '200',
        vocab_spreadsheet_id: 'DEMO_VOCAB_SHEET', cost_guard_reason: '', review_examples: '3', audio_retention_days: '180',
      },
      logs: [
        { at: iso(3600000 * 2), actor: 'hocvien1@demo.local', action: 'submit_attempt', target: 'demo_a3', detail: '{"part":1}' },
        { at: iso(3600000 * 4), actor: 'hocvien.moi@demo.local', action: 'access_request', target: 'hocvien.moi@demo.local', detail: '{}' },
        { at: iso(86400000 * 2), actor: 'teacher@demo.local', action: 'review', target: 'demo_a2', detail: '{"overall":6.5}' },
      ],
      decks: [
        { deck_id: 'd_u1', parent_id: '', title: 'Urban Life & Sustainability', word_count: 4, builtin: true },
        { deck_id: 'd_u1_t1', parent_id: 'd_u1', title: 'Test 1 · Environment', word_count: 4, builtin: true },
        { deck_id: 'd_u2', parent_id: '', title: 'Academic Collocations', word_count: 4, builtin: false },
      ],
      wordsByDeck: {
        d_u1: [
          { word_id: 'd_u1_t1-1', headword: 'sustainable', pos: 'adj', meaning: 'bền vững, thân thiện môi trường' },
          { word_id: 'd_u1_t1-2', headword: 'commute', pos: 'v/n', meaning: 'đi làm/đi học hằng ngày' },
          { word_id: 'd_u1_t1-3', headword: 'alleviate', pos: 'v', meaning: 'giảm nhẹ, xoa dịu (áp lực, tắc nghẽn)' },
          { word_id: 'd_u1_t1-4', headword: 'pedestrian zone', pos: 'n', meaning: 'khu vực phố đi bộ' },
        ],
        d_u1_t1: [
          { word_id: 'd_u1_t1-1', headword: 'sustainable', pos: 'adj', meaning: 'bền vững, thân thiện môi trường' },
          { word_id: 'd_u1_t1-2', headword: 'commute', pos: 'v/n', meaning: 'đi làm/đi học hằng ngày' },
          { word_id: 'd_u1_t1-3', headword: 'alleviate', pos: 'v', meaning: 'giảm nhẹ, xoa dịu' },
          { word_id: 'd_u1_t1-4', headword: 'pedestrian zone', pos: 'n', meaning: 'khu vực phố đi bộ' },
        ],
        d_u2: [
          { word_id: 'd_u2-1', headword: 'ubiquitous', pos: 'adj', meaning: 'có mặt khắp nơi' },
          { word_id: 'd_u2-2', headword: 'unplug', pos: 'v', meaning: 'tạm rời thiết bị điện tử để nghỉ ngơi' },
          { word_id: 'd_u2-3', headword: 'pick up a skill', pos: 'phr', meaning: 'học lỏm / trau dồi một kỹ năng' },
          { word_id: 'd_u2-4', headword: 'clear my head', pos: 'phr', meaning: 'thư giãn, giải toả đầu óc' },
        ],
      },
      dueWords: [
        { word_id: 'd_u1_t1-1', headword: 'sustainable', pos: 'adj', meaning: 'bền vững' },
        { word_id: 'd_u2-2', headword: 'unplug', pos: 'v', meaning: 'tạm rời màn hình' },
        { word_id: 'd_u2-1', headword: 'ubiquitous', pos: 'adj', meaning: 'phổ biến khắp nơi' },
      ],
    };
  }

  function ensureState() {
    if (!state) { state = initialState(); audioStore = new Map(); }
    return state;
  }

  function qView(q, role) {
    const s = ensureState();
    const mine = s.attempts.filter((a) => a.email === 'demo@hocspeaking.local' && a.question_id === q.id);
    const last = mine.filter((a) => a.status === 'done')[0];
    return {
      id: q.id, part: Number(q.part), topic: q.topic, text: q.text, quarters: q.quarters || '',
      p2_id: q.p2_id || '', p3_label: q.p3_label || '', p3_topic: q.p3_topic || '',
      owner_email: q.owner_email || '', target_words: q.target_words || '[]',
      needs_review: !!q.needs_review, cue_points: clone(q.cue_points || []),
      has_samples: (q.samples || []).length, followup: !!q.followup,
      custom: !!q.owner_email && !q.followup,
      practiced: mine.length, last_band: last ? Number(last.overall) : null,
      _role: role,
    };
  }

  function attemptView(a, full) {
    const o = {
      attempt_id: a.attempt_id, email: a.email, question_id: a.question_id, test_id: a.test_id || '',
      part: Number(a.part), mode: a.mode, status: a.status, duration_s: Number(a.duration_s || 0),
      created_at: a.created_at, graded_at: a.graded_at || '', error: a.error || '',
      bands: a.bands ? clone(a.bands) : null, overall: a.overall !== undefined && a.overall !== null ? Number(a.overall) : null,
      reviewed: !!a.reviewed_at, has_audio: !!a.has_audio, question_text: a.question_text,
    };
    if (full) {
      o.result = a.result ? clone(a.result) : null;
      o.review = a.review ? clone(a.review) : null;
      o.reviewed_by = a.reviewed_by || '';
      o.target_words = clone(a.target_words || []);
    }
    return o;
  }

  function testView(t, withQuestions, role) {
    const s = ensureState();
    const o = {
      test_id: t.test_id, status: t.status, created_at: t.created_at, submitted_at: t.submitted_at || '',
      graded_at: t.graded_at || '', error: t.error || '',
      bands: t.bands ? clone(t.bands) : null, overall: t.overall !== null && t.overall !== undefined ? Number(t.overall) : null,
    };
    if (withQuestions) {
      const byId = {};
      s.questions.forEach((q) => { byId[q.id] = q; });
      const mapQ = (id) => (byId[id] ? qView(byId[id], role) : null);
      o.plan = {
        part1: (t.plan.part1 || []).map(mapQ).filter(Boolean),
        part2: mapQ(t.plan.part2),
        part3: (t.plan.part3 || []).map(mapQ).filter(Boolean),
      };
      o.result = t.result ? clone(t.result) : null;
      o.answers = s.attempts.filter((a) => a.test_id === t.test_id).map((a) => attemptView(a, false));
    }
    return o;
  }

  function buildDemoGrade(q, a, targetBand) {
    const heard = String(a.live_transcript || '').trim();
    const baseTranscript = heard.length > 18
      ? heard + ' [pause 1s] Actually, it help me a lot in daily life.'
      : 'Well, uh, I think this is quite important to me [pause 2s] because it help me improve my daily routine and feel more relax after work.';
    const errors = heard.length > 18
      ? [{ quote: 'it help me a lot', type: 'grammar', fix: 'it helps me a lot', explain: 'Chủ ngữ số ít "it" chia động từ thêm -s (helps).' }]
      : [
          { quote: 'it help me', type: 'grammar', fix: 'it helps me', explain: 'Chủ ngữ ngôi 3 số ít "it" chia động từ thêm -s (helps).' },
          { quote: 'feel more relax', type: 'grammar', fix: 'feel more relaxed', explain: 'Dùng tính từ đuôi -ed (relaxed) diễn tả cảm xúc.' },
        ];
    const bands = q.part === 2 ? { FC: 6.5, LR: 6.5, GRA: 6.0, P: 6.5 } : { FC: 6.5, LR: 6.0, GRA: 6.0, P: 6.5 };
    const overall = overallBand(bands);
    const wordsCount = baseTranscript.replace(/\[[^\]]+\]/g, '').trim().split(/\s+/).filter(Boolean).length;
    const dur = Math.max(1, Number(a.duration_s) || 12);
    const twList = (a.target_words || []).map((w) => ({
      word: w,
      used: baseTranscript.toLowerCase().includes(String(w).toLowerCase()),
      correct: baseTranscript.toLowerCase().includes(String(w).toLowerCase()),
      comment: baseTranscript.toLowerCase().includes(String(w).toLowerCase()) ? 'Mẫu demo: từ đã xuất hiện hợp ngữ cảnh.' : 'Mẫu demo: bạn chưa đưa từ này vào câu trả lời.',
    }));
    const modelTarget = Math.min(9, Number(targetBand || 6.5) + 1);
    const followUps = q.part === 2 ? [
      'You talked about your personal experience — what part was the most challenging for you at first?',
      'Would you recommend this experience to a close friend who has a busy schedule?',
    ] : [];

    return {
      bands, overall, followUps,
      result: {
        status: 'ok',
        summary: 'Kết quả Demo (trên trình duyệt, 0 gọi Gemini): bạn vừa ghi âm ' + dur + ' giây và có thể bấm "▶ Nghe lại bài mình" ở cuối trang. Bản thật sẽ do Gemini nghe trực tiếp giọng nói để chấm.',
        transcript: baseTranscript,
        metrics: { duration_sec: dur, words: wordsCount, wpm: Math.round(wordsCount * 60 / dur), long_pauses: 1, fillers: 1, self_corrections: 0 },
        criteria: {
          FC: { band: bands.FC, evidence: [baseTranscript.slice(0, 58)], descriptor: 'Trình bày mạch lạc, giữ được nhịp nói vừa phải.', holding_back: 'Có chỗ ngập ngừng ngắn khi nối ý.', to_next_band: 'Mở rộng thêm một ví dụ ngắn để tăng chiều sâu.' },
          LR: { band: bands.LR, evidence: ['improve my daily routine'], descriptor: 'Từ vựng rõ nghĩa, phù hợp câu hỏi.', holding_back: 'Chưa nhiều collocation nâng cao.', to_next_band: 'Thay từ quen thuộc bằng cụm tự nhiên ở band ' + modelTarget.toFixed(1) + '.' },
          GRA: { band: bands.GRA, evidence: [errors[0].quote], descriptor: 'Câu đơn và câu ghép rõ ý, còn lỗi chia động từ số ít.', holding_back: 'Chú ý chia -s/-ed ổn định khi nói liên tục.', to_next_band: 'Dùng thêm mệnh đề quan hệ hoặc câu điều kiện chính xác.' },
          P: { band: bands.P, evidence: ['important / routine'], descriptor: 'Nhìn chung dễ hiểu, ngữ điệu ổn định.', holding_back: 'Âm cuối cần bật rõ hơn.', to_next_band: 'Giữ âm cuối và nhấn trọng âm tự nhiên.' },
        },
        errors,
        pronunciation: {
          prosody: 'Nhịp nói rõ ràng; nên ngắt nhẹ giữa các cụm ý chính.',
          words: [
            { word: 'routine', ipa: '/ruːˈtiːn/', issue: 'word_stress', heard: 'ru-tin', tip: 'Trọng âm rơi vào âm tiết thứ hai /ˈtiːn/.' },
            { word: 'relaxed', ipa: '/rɪˈlækst/', issue: 'final_sound', heard: 'ri-lắc', tip: 'Bật rõ cụm âm cuối /kst/.' },
          ],
        },
        target_words: twList,
        next_steps: [
          'Mở lại bài ghi âm vừa thu bằng nút "▶ Nghe lại bài mình" để tự kiểm tra âm cuối.',
          'Thử tính năng "Nói lại bản đã sửa" hoặc "Shadowing câu này" với câu mẫu band ' + modelTarget.toFixed(1) + '.',
        ],
        model_answer: q.part === 2
          ? 'I would love to describe this experience in detail because it completely shifted how I manage my daily routine, making me noticeably more confident and disciplined.'
          : 'Personally, I find this plays a vital role in helping me recharge and stay focused throughout a demanding week.',
        upgrades: [{ from: 'help me improve my daily routine', to: 'streamline my daily routine', why: 'Collocation tự nhiên ở band ' + modelTarget.toFixed(1) }],
        ideas: ['Thêm một ví dụ cụ thể về thời gian hoặc địa điểm để câu trả lời sinh động hơn.'],
        follow_ups: followUps,
      },
    };
  }

  async function api(action, payload) {
    const p = payload || {};
    const s = ensureState();
    const role = currentRole();
    const email = 'demo@hocspeaking.local';
    const userObj = {
      email, role, role_label: ROLE_LABEL[role], name: 'Khách xem Demo', reminder_hour: '',
      target_band: s.targetBand, prefs: clone(s.prefs), agreed: true,
    };

    if (role === 'viewer' && VIEWER_BLOCK.indexOf(action) >= 0) throw err('forbidden', 'Tài khoản Viewer chỉ được xem.');
    if (role === 'learner' && EDITOR_ONLY.indexOf(action) >= 0) throw err('forbidden', 'Bạn không có quyền thực hiện thao tác này.');

    if (action === 'appInfo') return { invite_only: s.config.invite_only === 'true' };
    if (action === 'me') return { user: userObj, config: role === 'learner' || role === 'viewer' ? { default_target_band: s.config.default_target_band, maintenance: s.config.maintenance, ai_enabled: s.config.ai_enabled } : clone(s.config) };
    if (action === 'savePrefs') {
      if (p.target_band !== undefined) s.targetBand = String(Number(p.target_band));
      ['voice', 'rate', 'accent'].forEach((k) => { if (p[k] !== undefined) s.prefs[k] = String(p[k]); });
      return clone(s.prefs);
    }
    if (action === 'myUsage') {
      return {
        used_today: s.usedToday, limit: role === 'owner' ? 0 : 30,
        system_used: role === 'owner' ? 12 + s.usedToday : undefined,
        system_cap: role === 'owner' ? Number(s.config.system_daily_cap) || 200 : undefined,
        ai_enabled: s.config.ai_enabled === 'true', cost_guard_reason: s.config.cost_guard_reason || '',
      };
    }
    if (action === 'myStats') {
      const done = s.attempts.filter((a) => a.email === email && a.status === 'done');
      return {
        attempts: done.length,
        series: [
          { week: '2026-11-02', n: 3, overall: 5.5, FC: 5.5, LR: 5.5, GRA: 5.0, P: 6.0 },
          { week: '2026-11-09', n: 4, overall: 6.0, FC: 6.0, LR: 6.0, GRA: 5.5, P: 6.0 },
          { week: '2026-11-16', n: 5, overall: 6.0, FC: 6.5, LR: 6.0, GRA: 6.0, P: 6.0 },
          { week: '2026-11-23', n: Math.max(2, done.length), overall: 6.5, FC: 6.5, LR: 6.5, GRA: 6.0, P: 6.5 },
        ],
        top_errors: [
          { error: 'grammar: feel relax → feel relaxed', count: 3 },
          { error: 'collocation: spend money for → spend money on', count: 2 },
          { error: 'grammar: it save → it saves', count: 2 },
        ],
        streak: 5,
        target_band: Number(s.targetBand) || 6.5,
      };
    }

    if (action === 'listQuestions') {
      return s.questions.filter((q) => !q.followup && (!q.needs_review || role === 'owner') && (!p.part || String(q.part) === String(p.part)))
        .map((q) => qView(q, role));
    }
    if (action === 'getQuestion') {
      const q = s.questions.find((x) => x.id === p.id);
      if (!q) throw err('notfound', 'Không tìm thấy câu hỏi');
      return qView(q, role);
    }
    if (action === 'getSamples') {
      const q = s.questions.find((x) => x.id === p.question_id);
      if (!q) throw err('notfound', 'Không tìm thấy câu hỏi');
      if (role === 'learner' && !s.attempts.some((a) => a.question_id === q.id && a.email === email)) {
        throw err('locked', 'Hãy trả lời câu này ít nhất 1 lần rồi mới xem câu mẫu.');
      }
      return { samples: clone(q.samples || []) };
    }
    if (action === 'practiceSet') {
      if (p.mode === 'p1_exam') {
        const ids = s.questions.filter((q) => q.part === 1 && !q.needs_review && !q.owner_email).slice(0, 6).map((q) => q.id);
        return { name: 'Part 1 như thi thật (Demo)', ids };
      }
      if (p.mode === 'p2p3') {
        const card = (p.p2_id && s.questions.find((q) => q.id === p.p2_id)) || s.questions.find((q) => q.part === 2);
        const p3 = s.questions.filter((q) => q.part === 3 && !q.followup && q.p2_id === card.id).map((q) => q.id);
        return { name: 'Part 2 → Part 3 (Demo)', p2_id: card.id, ids: [card.id].concat(p3) };
      }
      throw err('input', 'Chế độ không hợp lệ');
    }
    if (action === 'addQuestions') {
      const items = (p.items || []).slice(0, 20);
      const shared = p.scope === 'shared';
      if (shared && role !== 'owner') throw err('forbidden', 'Chỉ Editor/Owner thêm vào ngân hàng chung');
      const created = items.map((it, idx) => {
        const q = {
          id: 'd_custom_' + Date.now() + '_' + idx, part: Number(it.part) || 1, topic: it.topic || 'Khác',
          text: String(it.text || '').trim(), cue_points: Array.isArray(it.cue_points) ? it.cue_points : [],
          quarters: '', samples: [], p2_id: '', p3_label: '', p3_topic: '', needs_review: false,
          owner_email: shared ? '' : email, target_words: JSON.stringify(p.target_words || []), followup: false,
        };
        s.questions.push(q);
        return qView(q, role);
      });
      return created;
    }
    if (action === 'updateQuestion') {
      const q = s.questions.find((x) => x.id === p.id);
      if (!q) throw err('notfound', 'Không tìm thấy câu hỏi');
      const f = p.fields || {};
      if (f.part !== undefined) q.part = Number(f.part);
      if (f.topic !== undefined) q.topic = f.topic;
      if (f.text !== undefined) q.text = f.text;
      if (f.cue_points !== undefined) q.cue_points = f.cue_points.filter(Boolean);
      if (f.needs_review !== undefined) q.needs_review = !!f.needs_review;
      if (f.hidden) s.questions = s.questions.filter((x) => x.id !== q.id);
      return qView(q, role);
    }
    if (action === 'classifyQuestions') {
      return String(p.text || '').split(/\n+/).map((l) => l.trim()).filter((l) => l.length >= 6).slice(0, 20).map((t) => ({
        part: /^describe\b/i.test(t) ? 2 : 1, topic: 'Demo Classified', text: t, cue_points: /^describe\b/i.test(t) ? ['when it happened', 'who was with you', 'why it mattered'] : [], target_words: [],
      }));
    }

    if (action === 'submitAttempt') {
      const q = s.questions.find((x) => x.id === p.question_id);
      if (!q) throw err('notfound', 'Không tìm thấy câu hỏi');
      const id = 'da_' + Date.now() + '_' + Math.random().toString(16).slice(2, 6);
      if (p.audio_b64) audioStore.set(id, { b64: p.audio_b64, mime: p.mime || 'audio/wav' });
      const row = {
        attempt_id: id, email, question_id: q.id, question_text: q.text, test_id: p.test_id || '',
        part: q.part, mode: p.mode || 'practice', status: p.mode === 'test' ? 'test_pending' : 'queued',
        duration_s: Math.max(1, Math.round(Number(p.duration) || 0)), live_transcript: p.live_transcript || '',
        target_words: p.target_words || JSON.parse(q.target_words || '[]'),
        created_at: new Date().toISOString(), graded_at: '', error: '', bands: null, overall: null,
        reviewed: false, reviewed_by: '', review: null, has_audio: !!p.audio_b64, result: null,
      };
      s.attempts.unshift(row);
      return attemptView(row, false);
    }
    if (action === 'gradeAttempt') {
      const a = s.attempts.find((x) => x.attempt_id === p.attempt_id);
      if (!a) throw err('notfound', 'Không tìm thấy bài');
      await new Promise((res) => setTimeout(res, 550));
      const q = s.questions.find((x) => x.id === a.question_id) || { part: a.part };
      const g = buildDemoGrade(q, a, s.targetBand);
      a.status = 'done'; a.graded_at = new Date().toISOString();
      a.bands = g.bands; a.overall = g.overall; a.result = g.result;
      s.usedToday++;
      if (q.part === 2 && g.followUps.length) {
        g.followUps.forEach((ft, i) => {
          const fid = 'fu_' + a.attempt_id + '_' + i;
          if (!s.questions.some((x) => x.id === fid)) {
            s.questions.push({ id: fid, part: 3, topic: q.topic || 'Part 2', text: ft, quarters: '', p2_id: q.id, p3_label: '', p3_topic: '', owner_email: email, target_words: '[]', needs_review: false, cue_points: [], followup: true, samples: [] });
          }
        });
      }
      return attemptView(a, true);
    }
    if (action === 'followUps') {
      const prefix = 'fu_' + p.attempt_id + '_';
      return s.questions.filter((q) => q.id.indexOf(prefix) === 0).map((q) => qView(q, role));
    }
    if (action === 'getAttempt') {
      const a = s.attempts.find((x) => x.attempt_id === p.attempt_id);
      if (!a) throw err('notfound', 'Không tìm thấy bài');
      return attemptView(a, true);
    }
    if (action === 'myAttempts') {
      return s.attempts.filter((a) => a.email === email && (!p.question_id || a.question_id === p.question_id))
        .slice(0, Number(p.limit) || 200).map((a) => attemptView(a, false));
    }
    if (action === 'getAudio') {
      const au = audioStore.get(p.attempt_id);
      if (!au) throw err('notfound', 'Bản ghi mẫu không có audio; hãy thu thử bằng micro để nghe lại giọng của bạn.');
      return au;
    }
    if (action === 'deleteAttempt') {
      audioStore.delete(p.attempt_id);
      s.attempts = s.attempts.filter((a) => a.attempt_id !== p.attempt_id);
      return { ok: true };
    }

    if (action === 'myTests') return s.tests.filter((t) => t.status !== 'abandoned').map((t) => testView(t, false, role));
    if (action === 'startTest') {
      s.tests.forEach((t) => { if (t.status === 'in_progress') t.status = 'abandoned'; });
      const card = s.questions.find((q) => q.part === 2);
      const p1 = s.questions.filter((q) => q.part === 1 && !q.needs_review && !q.owner_email).slice(0, 3).map((q) => q.id);
      const p3 = s.questions.filter((q) => q.part === 3 && !q.followup && q.p2_id === card.id).slice(0, 2).map((q) => q.id);
      const t = { test_id: 'dt_' + Date.now(), email, status: 'in_progress', created_at: new Date().toISOString(), submitted_at: '', graded_at: '', error: '', plan: { quarter: p.quarter || '', part1: p1, part2: card.id, part3: p3 }, bands: null, overall: null, result: null };
      s.tests.unshift(t);
      return testView(t, true, role);
    }
    if (action === 'testFollowUps') {
      const t = s.tests.find((x) => x.test_id === p.test_id);
      if (!t || t.status !== 'in_progress') return [];
      const fid = 'fu_' + p.attempt_id + '_0';
      const fu = { id: fid, part: 3, topic: 'A Practical Skill', text: 'You mentioned learning this skill outside school — what kept you motivated to keep practicing?', quarters: '', p2_id: t.plan.part2, p3_label: '', p3_topic: '', owner_email: email, target_words: '[]', needs_review: false, cue_points: [], followup: true, samples: [] };
      if (!s.questions.some((q) => q.id === fid)) s.questions.push(fu);
      t.plan.part3 = [fid].concat(t.plan.part3);
      return [qView(fu, role)];
    }
    if (action === 'finishTest') {
      const t = s.tests.find((x) => x.test_id === p.test_id);
      if (!t) throw err('notfound', 'Không tìm thấy bài thi');
      await new Promise((res) => setTimeout(res, 650));
      const ids = t.plan.part1.concat([t.plan.part2], t.plan.part3);
      const bands = { FC: 7, LR: 6, GRA: 6, P: 7 };
      t.status = 'graded'; t.submitted_at = new Date().toISOString(); t.graded_at = t.submitted_at;
      t.bands = bands; t.overall = overallBand(bands);
      t.result = {
        status: 'ok',
        summary: 'Kết quả thi thử Demo (chấm tổng cuối bài, 0 gọi Gemini). Các phần trả lời đều được lưu audio tạm trên trình duyệt để bạn bấm nghe lại từng câu.',
        criteria: {
          FC: { band: 7, evidence: ['Hoàn thành liên mạch cả 3 phần thi'], descriptor: 'Nói dài tự nhiên, ít ngập ngừng.', holding_back: 'Đôi lúc dừng tìm ý ở Part 3.', to_next_band: 'Dùng từ nối đa dạng hơn.' },
          LR: { band: 6, evidence: ['Đủ từ cho chủ đề quen và xã hội'], descriptor: 'Truyền đạt rõ ý.', holding_back: 'Ít collocation học thuật.', to_next_band: 'Dùng từ chính xác và ít lặp.' },
          GRA: { band: 6, evidence: ['Kết hợp câu đơn và câu phức'], descriptor: 'Còn vài lỗi ngữ pháp nhỏ.', holding_back: 'Chia thì chưa đều.', to_next_band: 'Tăng câu phức chính xác.' },
          P: { band: 7, evidence: ['Dễ nghe, nhấn trọng âm tự nhiên'], descriptor: 'Kiểm soát phát âm ổn định.', holding_back: 'Âm cuối đôi chỗ còn nhẹ.', to_next_band: 'Giữ đều âm cuối.' },
        },
        answers: ids.map((qid, i) => {
          const at = s.attempts.find((a) => a.test_id === t.test_id && a.question_id === qid);
          return { index: i, transcript: (at && at.live_transcript) || '(Bản ghi thử Demo cho câu ' + (i + 1) + ')', comment: 'Demo: câu trả lời rõ ràng, có thể bấm Nghe lại bên dưới.', key_errors: [] };
        }),
        strengths: ['Giữ nhịp thi liền mạch từ Part 1 đến Part 3.'],
        next_steps: ['Nghe lại từng câu vừa ghi âm và luyện thêm câu Part 3.'],
      };
      s.usedToday++;
      return testView(t, true, role);
    }
    if (action === 'getTest') {
      const t = s.tests.find((x) => x.test_id === p.test_id);
      if (!t) throw err('notfound', 'Không tìm thấy bài thi');
      return testView(t, true, role);
    }
    if (action === 'abandonTest') {
      const t = s.tests.find((x) => x.test_id === p.test_id);
      if (t && t.status === 'in_progress') t.status = 'abandoned';
      return { ok: true };
    }

    if (action === 'vocabDecks') return clone(s.decks);
    if (action === 'vocabWords') return clone(s.wordsByDeck[p.deck_id] || []);
    if (action === 'vocabDue') return clone(s.dueWords);
    if (action === 'genVocabQuestions') {
      const ws = (p.words || []).map((w) => w.headword || w).filter(Boolean);
      const n = Math.min(6, Math.max(2, Number(p.count) || 4));
      const templates = [
        { part: 1, text: `How often do you think about ${ws[0] || 'this topic'} in your daily life?`, cue_points: [] },
        { part: 2, text: `Describe a situation connected with "${ws[0] || 'daily life'}" that left an impression on you.`, cue_points: ['what happened', 'who was involved', 'how you reacted', 'and explain why you remember it'] },
        { part: 3, text: `Why is ${ws[ws.length - 1] || 'this trend'} becoming more relevant to young people today?`, cue_points: [] },
        { part: 3, text: `What challenges might arise when trying to apply ${ws[0] || 'new ideas'} on a larger scale?`, cue_points: [] },
      ];
      const created = templates.slice(0, n).map((tpl, idx) => {
        const q = {
          id: 'd_vq_' + Date.now() + '_' + idx, part: tpl.part, topic: 'Từ vựng – ' + (p.deck_title || 'Demo'),
          text: tpl.text, cue_points: tpl.cue_points, quarters: '', samples: [], p2_id: '', p3_label: '', p3_topic: '',
          needs_review: false, owner_email: email, target_words: JSON.stringify(ws.slice(0, 4)), followup: false,
        };
        s.questions.push(q);
        return qView(q, role);
      });
      return created;
    }

    if (action === 'reviewQueue') {
      return s.attempts.filter((a) => a.status === 'done' && (p.all ? true : !a.reviewed_at)).map((a) => attemptView(a, false));
    }
    if (action === 'calibrationStats') {
      const sum = { FC: 0, LR: 0, GRA: 0, P: 0 };
      s.calibration.forEach((c) => CRIT.forEach((k) => { sum[k] += (Number(c.ai_bands[k]) || 0) - (Number(c.teacher_bands[k]) || 0); }));
      const mean = {};
      CRIT.forEach((k) => { mean[k] = s.calibration.length ? Math.round(sum[k] / s.calibration.length * 100) / 100 : 0; });
      return { n: s.calibration.length, mean_ai_minus_teacher: mean };
    }
    if (action === 'reviewAttempt') {
      const a = s.attempts.find((x) => x.attempt_id === p.attempt_id);
      if (!a) throw err('notfound', 'Không tìm thấy bài');
      const aiBands = clone(a.bands);
      const bands = {};
      CRIT.forEach((c) => { bands[c] = Number(p.bands[c]); });
      const ov = overallBand(bands);
      a.review = { bands, overall: ov, ai_bands: aiBands, ai_overall: a.overall, comment: p.comment || '' };
      a.reviewed_by = email; a.reviewed_at = new Date().toISOString(); a.reviewed = true;
      a.bands = bands; a.overall = ov;
      if (CRIT.some((c) => Math.abs(bands[c] - aiBands[c]) >= 0.5)) {
        s.calibration.push({ id: 'cal_' + Date.now(), attempt_id: a.attempt_id, part: a.part, ai_bands: aiBands, teacher_bands: bands, reason: p.comment || '', by: email, at: a.reviewed_at });
      }
      return attemptView(a, true);
    }

    if (action === 'listUsers') return { users: clone(s.users), requests: clone(s.requests.filter((r) => r.status === 'pending')) };
    if (action === 'inviteUsers') {
      const list = String(p.emails || '').split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
      const results = list.map((em) => {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return { email: em, status: 'invalid' };
        s.users.push({ email: em, role: p.role || 'learner', role_label: ROLE_LABEL[p.role] || 'Học viên', status: 'active', created_at: new Date().toISOString(), approved_by: email });
        return { email: em, status: 'invited' };
      });
      return { results, users: { users: clone(s.users), requests: clone(s.requests.filter((r) => r.status === 'pending')) } };
    }
    if (action === 'setRole') {
      const em = String(p.email || '').trim().toLowerCase();
      if (p.role === 'revoke') {
        const u = s.users.find((x) => x.email === em);
        if (u) u.status = 'revoked';
      } else {
        const u = s.users.find((x) => x.email === em);
        if (u) { u.role = p.role; u.status = 'active'; }
        else s.users.push({ email: em, role: p.role, role_label: p.role, status: 'active', created_at: new Date().toISOString(), approved_by: email });
        s.requests.forEach((r) => { if (r.requester === em) r.status = 'approved'; });
      }
      return { users: clone(s.users), requests: clone(s.requests.filter((r) => r.status === 'pending')) };
    }
    if (action === 'setUserQuota') return { ok: true };
    if (action === 'getConfig') return clone(s.config);
    if (action === 'updateConfig') {
      Object.keys(p.values || {}).forEach((k) => {
        if (OWNER_ONLY_CFG.indexOf(k) >= 0 && role !== 'owner') throw err('forbidden', 'Chỉ Owner đổi mục này');
        s.config[k] = String(p.values[k]);
      });
      return clone(s.config);
    }
    if (action === 'auditLog') return clone(s.logs);
    if (action === 'deleteMyData') { reset(); exit(); return { ok: true, attempts: 0 }; }

    throw err('input', 'Thao tác Demo không hỗ trợ: ' + action);
  }

  function reset() { state = null; audioStore = new Map(); }
  function clear() {
    const st = getStorage();
    if (st) try { st.removeItem(ROLE_KEY); } catch (e) { /* bỏ qua */ }
    if (root.HS && root.HS.Api && root.HS.Api.session === 'DEMO') root.HS.Api.session = null;
  }
  function shouldRestore() { const st = getStorage(); return !!(st && st.getItem(ROLE_KEY)); }
  function enter(sub) {
    ensureState();
    setRoleStorage(currentRole());
    if (root.HS && root.HS.Api) root.HS.Api.session = 'DEMO';
    if (root.HSApp) root.HSApp.qs = null;
    const validSub = sub && /^(practice|test|history|vocab|teacher|admin|settings)$/.test(sub) ? '#/' + sub : '#/';
    if (typeof history !== 'undefined' && typeof location !== 'undefined') {
      history.replaceState(null, '', location.pathname + validSub);
    }
    if (root.HSApp && root.HSApp.boot) return root.HSApp.boot();
  }
  function restore() {
    ensureState();
    if (root.HS && root.HS.Api) root.HS.Api.session = 'DEMO';
    if (root.HSApp && root.HSApp.boot) return root.HSApp.boot();
  }
  function exit() {
    clear();
    reset();
    if (root.HS && root.HS.LS) ['hs.user', 'hs.config', 'hs.qcache', 'hs.notes', 'hs.seq'].forEach(root.HS.LS.del);
    if (root.HSApp) { root.HSApp.user = null; root.HSApp.qs = null; }
    if (typeof history !== 'undefined' && typeof location !== 'undefined') {
      history.replaceState(null, '', location.pathname + '#/');
    }
    if (root.HSApp && root.HSApp.go) root.HSApp.go();
  }
  function banner() {
    return `<div class="notice row small" id="demobar" style="margin:0 0 14px;justify-content:space-between">
      <span><b>🎯 Chế độ Demo</b> · dữ liệu mẫu trên trình duyệt (0đ, không gọi máy chủ)</span>
      <span class="row" style="gap:6px">
        <select class="input sm" id="demorole" aria-label="Đổi vai xem thử" style="width:auto">
          <option value="owner">Vai: Đầy đủ</option>
          <option value="learner">Vai: Học viên</option>
          <option value="viewer">Vai: Viewer</option>
        </select>
        <button type="button" class="btn sm" id="demoexit">Thoát Demo</button>
      </span>
    </div>`;
  }
  function bindBanner() {
    const sel = document.getElementById('demorole');
    const ex = document.getElementById('demoexit');
    if (sel) {
      sel.value = currentRole();
      sel.onchange = async () => {
        setRoleStorage(sel.value);
        if (root.HSApp) {
          root.HSApp.qs = null;
          await root.HSApp.refreshMe();
          root.HSApp.go();
        }
      };
    }
    if (ex) ex.onclick = exit;
  }

  root.HSDemo = { enter, restore, shouldRestore, clear, exit, banner, bindBanner, api, reset };
})(typeof window !== 'undefined' ? window : globalThis);
