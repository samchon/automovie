# Audio models

Follow [model choice](../../production/model-choice.md) for the role below. Check rights under [source choice](../acquisition.md#source-choice).

<!-- @reference Every linked page was opened on 2026-12-23. -->

The model facts below were checked on 2026-12-23.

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

Check the language coverage of the exact checkpoint.

A model that recognizes speech, or offers only its own speakers, cannot clone a reference.

### Voice cloning

[VoxCPM2](https://github.com/OpenBMB/VoxCPM) designs voices from text, clones from reference audio, or continues a reference with its transcript. It covers 30 languages, with Apache-2.0 code and weights.

[Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) uses Base for arbitrary reference cloning, VoiceDesign for descriptions and CustomVoice for supplied speakers. Its Apache-2.0 releases cover ten languages.

[CosyVoice3](https://github.com/QwenAudio/CosyVoice) offers cross-language reference cloning and performance instructions. The [Fun-CosyVoice3-0.5B-2512 checkpoint](https://huggingface.co/FunAudioLLM/Fun-CosyVoice3-0.5B-2512) covers nine languages under Apache-2.0. Its [examples](https://github.com/QwenAudio/CosyVoice/blob/main/example.py) distinguish instruction and reference modes.

[GPT-SoVITS](https://github.com/RVC-Boss/GPT-SoVITS) offers reference synthesis and few-shot voice adaptation. Adaptation adds preparation of training recordings. The repository is MIT, so check pretrained components and recordings separately.

[Chatterbox](https://github.com/resemble-ai/chatterbox) provides multilingual reference cloning, while Turbo and Nano target English with smaller models.

[XTTS-v2](https://huggingface.co/coqui/XTTS-v2) clones from one or several references across 17 languages. Its weights use the Coqui Public Model License, which the maintained [TTS code fork](https://github.com/idiap/coqui-ai-TTS) does not relicense.

### Voice design and dialogue

[MOSS-TTS](https://github.com/OpenMOSS/MOSS-TTS) separates long speech, dialogue, voice design, realtime speech and effects. Its Apache-2.0 [v1.5 speech checkpoint](https://huggingface.co/OpenMOSS-Team/MOSS-TTS-v1.5) supports cloning and duration control across 31 languages.

[MOSS-TTSD](https://github.com/OpenMOSS/MOSS-TTSD) uses speaker-bound references and transcript prefixes for continued dialogue. Its speaker and language support belong to that release, separately from the single-speaker model.

[Fish Drama 3](https://huggingface.co/fishaudio/drama-3) generates multiple characters and long content with reference voices and local revisions. Its [direction guide](https://docs.fish.audio/features/text-to-speech/drama-3) distinguishes line delivery, momentary sounds and word-scoped changes. [S2-Pro](https://github.com/fishaudio/fish-speech) is a smaller previous generation.

Drama 3 uses the Fish Audio Community License. S2-Pro retains the Fish Audio Research License.

[Higgs TTS 3](https://huggingface.co/bosonai/higgs-tts-3-4b) offers conversational reference cloning and inline performance controls. Its custom license has a creator-use grant with attribution conditions, separate from hosted or product use.

### Emotion and continuation

[IndexTTS-2.5](https://github.com/index-tts/index-tts) separates speaker and emotion references, with speed and pronunciation controls. Its speed control scales the duration by a factor. The exact duration control described for IndexTTS-2 is not enabled in that release. Read its Bilibili Model Use License.

[F5-TTS](https://github.com/SWivid/F5-TTS) uses flow matching for reference-and-transcript continuation. Its [inference guide](https://github.com/SWivid/F5-TTS/blob/main/src/f5_tts/infer/README.md) covers reference trimming, punctuation and number readings. Code is MIT, while official [weights](https://huggingface.co/SWivid/F5-TTS) use CC-BY-NC-4.0. Verify community checkpoints separately.

### Converting a performance

[OpenVoice V2](https://github.com/myshell-ai/OpenVoice) separates base speech synthesis from tone-color conversion, supporting six languages under MIT. Use it for performance conversion. Reference-conditioned TTS can choose new timing.

### Other roles

[VibeVoice](https://github.com/microsoft/VibeVoice) separates ASR and realtime synthesis from its original TTS release, whose code Microsoft removed. An available recognizer or experimental speaker does not establish arbitrary-reference cloning.

[ElevenLabs](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices) uses bracket delivery tags for Eleven v3 and v4. Check pronunciation and pause capabilities by version. [Voice design](https://elevenlabs.io/docs/eleven-creative/voices/voice-design) separates voice traits from preview text. [Voice changer](https://elevenlabs.io/docs/overview/capabilities/voice-changer) converts an existing performance.

[Gemini 3.8 TTS](https://aistudio.google.com/docs/speech-generation#migration) uses structured speaker turns and a style field for sustained delivery. Its inline vocal events use angle brackets.

## Effects and ambience

| Need | Look for |
| --- | --- |
| One effect | A text-to-sound model with a duration control |
| A steady bed | Looping or continuation |
| Sound for a finished picture | Video input |

Count requested repetitions in the returned audio.

[ElevenLabs Sound Effects](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert) exposes duration, looping and prompt influence separately from the description. Verify requested repetitions in the returned audio.

[Stable Audio 3](https://github.com/Stability-AI/stable-audio-3) generates effects and instrumental music under Stability's Community License. Its [prompt guide](https://stability.ai/guides/stable-audio-3-prompt-guide) covers sources, acoustic character, stems, audio variations and continuation.

[MOSS-SoundEffect](https://github.com/OpenMOSS/MOSS-TTS) is another purpose-built effects model.

[MMAudio](https://github.com/hkchengrex/MMAudio) conditions sound on a video clip, optionally with text. Code is MIT and checkpoints CC-BY-NC-4.0.

## Music

Look for the control the score needs, such as a section plan, tempo, duration, instrumental output, lyrics, stems or continuation. Check which request mode offers it.

[ElevenLabs Music](https://elevenlabs.io/docs/api-reference/music/compose) accepts a single prompt or a structured composition plan. Controls for instrumental output and section durations depend on the request mode and model version.

[Lyria](https://aistudio.google.com/docs/music-generation) accepts text or an image for music. The clip and full-song endpoints have different duration behavior.
