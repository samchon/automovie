# Audio prompts

Set format, duration, language and speaker binding in the [endpoint's](models.md) fields instead of prompt text.

## Speech

### Spoken text

Write exact lines, spelling ambiguous numbers, dates and abbreviations as spoken and using pronunciation dictionaries, aliases or phonemes where readings matter. For [direct 3D synthesis](acquisition.md#take-adoption), sent text must match both dialogue line and receipt.

### Voice design

Describe lasting vocal traits separately from scene intonation. Reuse a designed voice's accepted audio as a cloning reference, because a seed alone cannot preserve identity.

### Performance and dialogue

<!-- @reference [ElevenLabs speech prompting](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices), [Gemini speech generation](https://aistudio.google.com/docs/speech-generation#prompting-guide), and [scenario-labs/skills](https://github.com/scenario-labs/skills): audio prompting uses different delivery and turn syntax. -->

State delivery in audible terms using the documented delivery field or inline notation apart from the transcript, because plain transcript fields can read stage directions or speaker names aloud.

Generate exchanges together where turn-taking is supported; otherwise align separate takes to the cut. Test the hardest line first, cast voices on identical words, [listen](listening.md) before batching and [adopt takes](acquisition.md#take-adoption) with text, controls and inputs.

## Voice cloning

Clone a voice for new words; convert a performance to keep existing timing and delivery. Check [permission](acquisition.md#source-choice) first.

Use a clean single-speaker reference matching the target delivery, trimmed at phrase boundaries to the required length and format, with any reference transcript verified and kept separate from new text. Bind each character to one accepted reference throughout (recording digest, conditioning mode and transcript) and still inspect each take for drift.

### Performance conversion

When words and timing work but voice drifts, [separate](film-sound.md#separation) dialogue first so music and effects are untouched, convert to the accepted voice, compare duration and word boundaries, listen for expression and artifacts, then replace the stem and recheck [sync](../video/diffusion/finishing.md#partial-repair).

## Effects and ambience

<!-- @reference [ElevenLabs sound effects](https://elevenlabs.io/docs/overview/capabilities/sound-effects) distinguishes generation controls from requested repetitions. [Stable Audio prompting](https://stability.ai/guides/stable-audio-3-prompt-guide) describes sources, triggers and acoustic perspective. -->

For effects, name source, action and sound at listener position; for ambience, describe the steady bed and permitted changes. Count requested repetitions, check loop seams and place separate effects in the cut for exact contact times.

## Music

<!-- @reference The [ElevenLabs composition endpoint](https://elevenlabs.io/docs/api-reference/music/compose) separates prompt and section-plan modes. -->

Specify role, instruments, pulse and arrangement, using section-plan, tempo or duration fields when the cue requires them. Measure accepted passages before aligning musical hits to cuts.
