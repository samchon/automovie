# Audio models

<!-- @reference Every linked page was opened on 2026-12-23. -->

Follow [model choice](../production/model-choice.md) and check rights under [source choice](acquisition.md#source-choice). These facts were checked on 2026-12-23. Verify languages, inputs, controls, normalization, limits, formats and seeds in the guide of the exact checkpoint or endpoint.

## Speech

| Need | Look for |
| --- | --- |
| A new voice from a description | Voice design, with the traits kept apart from the preview text |
| An existing voice on new lines | Reference cloning in the required language |
| Continued delivery | Continuation from reference audio with its transcript |
| An exact reading | Pronunciation and duration controls |
| An acted line | Delivery instructions, or an emotion reference apart from the voice reference |
| An exchange | One request that binds each speaker to a voice and takes turns |
| A performance already recorded | Voice conversion that keeps its timing |

### Voice cloning

| Model | Offers | Terms |
| --- | --- | --- |
| [VoxCPM2](https://github.com/OpenBMB/VoxCPM) | Voices designed from text, cloned from reference audio, or continued from a reference with its transcript, in 30 languages | Apache-2.0 code and weights |
| [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) | Base for arbitrary reference cloning, VoiceDesign for descriptions and CustomVoice for supplied speakers, in ten languages | Apache-2.0 |
| [CosyVoice3](https://github.com/QwenAudio/CosyVoice) | Cross-language reference cloning and performance instructions. Its [examples](https://github.com/QwenAudio/CosyVoice/blob/main/example.py) distinguish the two modes. | The [Fun-CosyVoice3-0.5B-2512 checkpoint](https://huggingface.co/FunAudioLLM/Fun-CosyVoice3-0.5B-2512) covers nine languages under Apache-2.0 |
| [GPT-SoVITS](https://github.com/RVC-Boss/GPT-SoVITS) | Reference synthesis and few-shot voice adaptation, which needs prepared training recordings | MIT repository; check pretrained components and recordings separately |
| [Chatterbox](https://github.com/resemble-ai/chatterbox) | Multilingual reference cloning; Turbo and Nano target English with smaller models | See its repository |
| [XTTS-v2](https://huggingface.co/coqui/XTTS-v2) | Cloning from one or several references across 17 languages | Coqui Public Model License, which the maintained [TTS code fork](https://github.com/idiap/coqui-ai-TTS) does not relicense |

### Voice design and dialogue

| Model | Offers | Terms |
| --- | --- | --- |
| [MOSS-TTS](https://github.com/OpenMOSS/MOSS-TTS) | Separate models for long speech, dialogue, voice design, realtime speech and effects. The [v1.5 speech checkpoint](https://huggingface.co/OpenMOSS-Team/MOSS-TTS-v1.5) clones and controls duration across 31 languages. | Apache-2.0 |
| [MOSS-TTSD](https://github.com/OpenMOSS/MOSS-TTSD) | Speaker-bound references and transcript prefixes for continued dialogue, with speakers and languages of its own release | See its repository |
| [Fish Drama 3](https://huggingface.co/fishaudio/drama-3) | Multiple characters and long content with reference voices and local revisions. Its [direction guide](https://docs.fish.audio/features/text-to-speech/drama-3) distinguishes line delivery, momentary sounds and word-scoped changes. | Fish Audio Community License |
| [S2-Pro](https://github.com/fishaudio/fish-speech) | The smaller generation before Drama 3 | Fish Audio Research License |
| [Higgs TTS 3](https://huggingface.co/bosonai/higgs-tts-3-4b) | Conversational reference cloning and inline performance controls | A custom license whose creator-use grant has attribution conditions, separate from hosted or product use |

### Emotion and continuation

| Model | Offers | Terms |
| --- | --- | --- |
| [IndexTTS-2.5](https://github.com/index-tts/index-tts) | Separate speaker and emotion references, with speed and pronunciation controls. Speed scales the duration by a factor; the exact duration control described for IndexTTS-2 is not enabled. | Bilibili Model Use License |
| [F5-TTS](https://github.com/SWivid/F5-TTS) | Flow matching for reference-and-transcript continuation. Its [inference guide](https://github.com/SWivid/F5-TTS/blob/main/src/f5_tts/infer/README.md) covers reference trimming, punctuation and number readings. | MIT code, CC-BY-NC-4.0 official [weights](https://huggingface.co/SWivid/F5-TTS); check community checkpoints separately |

### Conversion and hosted speech

- [OpenVoice V2](https://github.com/myshell-ai/OpenVoice), MIT, separates base speech synthesis from tone-color conversion in six languages. Use it for performance conversion, because reference-conditioned TTS can choose new timing.
- [ElevenLabs](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices) uses bracket delivery tags for Eleven v3 and v4. Check pronunciation and pause capabilities by version. [Voice design](https://elevenlabs.io/docs/eleven-creative/voices/voice-design) separates voice traits from preview text, and [Voice changer](https://elevenlabs.io/docs/overview/capabilities/voice-changer) converts an existing performance.
- [Gemini 3.8 TTS](https://aistudio.google.com/docs/speech-generation#migration) uses structured speaker turns, a style field for sustained delivery and inline vocal events in angle brackets.
- [VibeVoice](https://github.com/microsoft/VibeVoice) separates ASR and realtime synthesis from its original TTS release, whose code Microsoft removed. Neither its recognizer nor an experimental speaker clones an arbitrary reference.

## Effects and ambience

- [ElevenLabs Sound Effects](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert) exposes duration, looping and prompt influence separately from the description.
- [Stable Audio 3](https://github.com/Stability-AI/stable-audio-3) generates effects and instrumental music under Stability's Community License. Its [prompt guide](https://stability.ai/guides/stable-audio-3-prompt-guide) covers sources, acoustic character, stems, audio variations and continuation.
- [MOSS-SoundEffect](https://github.com/OpenMOSS/MOSS-TTS) is another purpose-built effects model.
- [MMAudio](https://github.com/hkchengrex/MMAudio) conditions sound on a video clip, optionally with text. Code is MIT and checkpoints CC-BY-NC-4.0.

## Music

- [ElevenLabs Music](https://elevenlabs.io/docs/api-reference/music/compose) accepts a single prompt or a structured composition plan. Controls for instrumental output and section durations depend on the request mode and model version.
- [Lyria](https://aistudio.google.com/docs/music-generation) accepts text or an image for music. The clip and full-song endpoints have different duration behavior.

## Combined audio

<!-- @reference Codex native audio capabilities and UI guardrails were checked in the Codex and ChatGPT tool guide on 2026-12-26. -->

- Codex native audio (checked on 2026-12-26) generates and layers stereo sound effects, ambience or room tone, instrumental music and synthetic speech or narration from a supplied script, with timeline cueing and conversational mix refinement. Check that the tool is available in the current Codex or ChatGPT UI before choosing this route (it is not an API), and verify its current guide for limits; it disallows voice cloning, singing or lyrics, artist imitation and uploading or editing pre-existing audio files. Adopt exported files under [take adoption](acquisition.md#take-adoption).
