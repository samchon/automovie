# Audio prompts

Use the [endpoint's](models.md) own settings for format, duration, language and speaker binding instead of prompt text.

## Speech

### Spoken text

Write the exact lines in the requested language. Resolve ambiguous numbers, dates and abbreviations to their intended readings, and use pronunciation dictionaries, aliases or phonemes for readings that matter. Check whether a language setting controls normalization, accent or both. For [direct 3D synthesis](acquisition.md#take-adoption), the text sent matches both the dialogue line and its receipt.

### Voice design

Describe the voice's lasting sound, such as regional pronunciation, pitch, resonance or texture. Keep the current scene's intonation and emphasis in its performance direction. Reuse a designed voice's accepted audio as a cloning reference, because a seed alone cannot preserve identity.

### Performance and dialogue

<!-- @reference [ElevenLabs speech prompting](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices), [Gemini speech generation](https://aistudio.google.com/docs/speech-generation#prompting-guide), and the [Scenario audio skill](https://github.com/scenario-labs/skills/blob/0a105d211a153584e697583b1f33d3562bcd6ab9/skills/scenario-audio/SKILL.md#speech-and-dialogue) use different delivery and turn syntax. -->

Describe the line's intent in audible terms, in the documented delivery field or inline notation, apart from the transcript. A plain transcript field may read a stage direction or speaker name aloud. Place breaths, laughs and pauses at the words they modify.

> Take the blue cup. Leave the rest.

> Speak quietly and pause briefly after "cup".

Generate an exchange together where the endpoint supports the required turn-taking. Otherwise place separate takes against the cut.

### First take

Try a complete representative line or exchange with the hardest reading or delivery, and compare voices on the same words when casting. [Listen](listening.md) before batching, and [adopt the take](acquisition.md#take-adoption) with its text, controls and inputs.

## Voice cloning

Clone a voice to speak new words, and convert a performance to retain its delivery. Check [permission](acquisition.md#source-choice) first.

Use a clean single-speaker reference whose delivery fits the task, because continuation carries its emotion, pace and recording character. Trim at complete phrase boundaries, retain the padding the model requires and match its length and format. Verify any reference transcript against the audio, and keep it separate from the new words.

Bind each character to the same accepted reference bytes throughout, and check each take for variation even so. Record the reference digest, conditioning mode and transcript. Fine-tuning also needs training recordings and separate verification.

### Performance conversion

When the words and delivery already work but the voice drifts, convert the existing speech to the accepted voice. [Separate](film-sound.md#separation) dialogue from the mix first so music and effects are not converted with it.

Compare duration and word boundaries with the source, and listen for retained expression, voice identity and artifacts. Replace the dialogue stem and recheck [synchronization](../video/diffusion/finishing.md#partial-repair).

## Effects and ambience

<!-- @reference [ElevenLabs sound effects](https://elevenlabs.io/docs/overview/capabilities/sound-effects) distinguishes generation controls from requested repetitions. [Stable Audio prompting](https://stability.ai/guides/stable-audio-3-prompt-guide) describes sources, triggers and acoustic perspective. -->

For an effect, describe a source, its action and the sound heard from the listener's position. Specify the attack, decay or material when they matter. For ambience, describe the steady bed and any permitted change in space or level.

> One porcelain cup touches a wooden counter. Close, dry tap with a short bright ring.

> Quiet pottery room from the doorway. Steady ventilation hum and distant rain against the windows. Keep the bed even.

Count requested repetitions in the returned audio, and check the onset, loop seam or change in perspective. For exact repetitions or contact times, place separate effects in the cut when generation cannot supply the timing.

## Music

<!-- @reference The [ElevenLabs composition endpoint](https://elevenlabs.io/docs/api-reference/music/compose) separates prompt and section-plan modes. The [Scenario soundtrack case](https://github.com/scenario-labs/skills/blob/0a105d211a153584e697583b1f33d3562bcd6ab9/skills/scenario-kinetic-film/references/sound.md#1-music-at-the-films-tempo) measures the used passage before placing the edit. -->

Describe the score's role, instruments, pulse and arrangement. Use a documented section plan or tempo and duration fields when the cue needs them, and separate lyric text and vocal direction where the endpoint has those roles.

> Instrumental score beneath the kitchen dialogue. Sparse piano and bowed bass hold a slow pulse. The bass falls away after the reply. End on one soft piano note with room for its decay.

Measure the accepted passage before placing a musical hit against a cut. Use the surrounding passage as context for a supported extension or repair.
