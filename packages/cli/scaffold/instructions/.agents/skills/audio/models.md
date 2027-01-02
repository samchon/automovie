# Audio models

Follow [model choice](../production/model-choice.md) and [check rights](acquisition.md#source-choice). Verify languages, inputs, controls, normalization, limits, formats and seeds in the exact checkpoint or endpoint guide.

Choose by the required performance and the rights to use the voice, recording, code and weights. Version, license and feature claims in these lists are unverified until checked against the linked provider documentation.

## Speech

| Need | Look for |
| --- | --- |
| A new voice from a description | Voice design with traits separate from preview text |
| An existing voice on new lines | Reference cloning in the required language |
| Continued delivery | Continuation from reference audio with its transcript |
| An exact reading | Pronunciation and duration controls |
| An acted line | Delivery instructions, or an emotion reference apart from the voice reference |
| An exchange | One request that binds each speaker to a voice and takes turns |
| A performance already recorded | Voice conversion that keeps its timing |

### Voice cloning

| Candidate | Verify before selecting |
| --- | --- |
| [VoxCPM2](https://github.com/OpenBMB/VoxCPM) | Distinguish voice design, cloning and transcript-based continuation. Check language coverage and Apache-2.0 terms for code and weights |
| [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) | Match Base to a voice reference, VoiceDesign to a description or CustomVoice to a supplied speaker. Check language support and Apache-2.0 terms |
| [CosyVoice3](https://github.com/QwenAudio/CosyVoice) | Separate cross-language cloning from delivery instructions. Confirm the [checkpoint](https://huggingface.co/FunAudioLLM/Fun-CosyVoice3-0.5B-2512) covers the required language and license |
| [GPT-SoVITS](https://github.com/RVC-Boss/GPT-SoVITS) | Prepare training recordings for adaptation. Verify rights to pretrained components and recordings separately from MIT code |
| [Chatterbox](https://github.com/resemble-ai/chatterbox) | Check multilingual support before using Turbo or Nano for a non-English voice |
| [XTTS-v2](https://huggingface.co/coqui/XTTS-v2) | Confirm language and reference count. Apply the checkpoint's Coqui Public Model License even when using a code fork |

### Voice design and dialogue

- Compare [MOSS-TTS](https://github.com/OpenMOSS/MOSS-TTS) variants for long speech, voice design, cloning, duration control and realtime output. For [MOSS-TTSD](https://github.com/OpenMOSS/MOSS-TTSD), check speaker limits, languages and transcript prefixes for continued dialogue.
- For [Fish Drama 3](https://huggingface.co/fishaudio/drama-3), map each character to a reference and check [direction syntax](https://docs.fish.audio/features/text-to-speech/drama-3) for local revisions, sounds and word-level delivery. Check the Community License separately from [S2-Pro](https://github.com/fishaudio/fish-speech) research terms.
- For [Higgs TTS 3](https://huggingface.co/bosonai/higgs-tts-3-4b), confirm support for conversational references and inline direction. Check creator attribution, hosted use and product rights separately.

### Emotion and continuation

- For [IndexTTS](https://github.com/index-tts/index-tts), check speaker and emotion inputs separately. Verify pronunciation and speed controls under the Bilibili Model Use License. Never treat speed scaling as exact duration control.
- For [F5-TTS](https://github.com/SWivid/F5-TTS), match the reference transcript after trimming. Check punctuation and number readings. Check noncommercial restrictions on the [official weights](https://huggingface.co/SWivid/F5-TTS) independently of MIT code and community checkpoints.

### Conversion and hosted speech

- To preserve timing, use performance conversion such as [OpenVoice V2](https://github.com/myshell-ai/OpenVoice) or [Voice Changer](https://elevenlabs.io/docs/overview/capabilities/voice-changer). Check the language and conversion rights.
- For [ElevenLabs](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices), verify bracket tags, pronunciation and pause controls by version. Keep [voice traits](https://elevenlabs.io/docs/eleven-creative/voices/voice-design) separate from preview text.
- For [Gemini TTS](https://aistudio.google.com/docs/speech-generation#migration), check structured turns, sustained style and inline vocal event syntax.
- For [VibeVoice](https://github.com/microsoft/VibeVoice), require explicit reference cloning support. Reject recognition-only or fixed-speaker variants for that task.

## Effects and ambience

- Set duration, looping and prompt influence independently for [ElevenLabs Sound Effects](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert).
- Compare [Stable Audio](https://github.com/Stability-AI/stable-audio-3) with [MOSS-SoundEffect](https://github.com/OpenMOSS/MOSS-TTS). Check support for stems, variations or continuation and verify Stability's Community License when applicable.
- For video-conditioned effects with [MMAudio](https://github.com/hkchengrex/MMAudio), verify text support and CC-BY-NC-4.0 checkpoint restrictions separately from MIT code.

## Music

- For [ElevenLabs Music](https://elevenlabs.io/docs/api-reference/music/compose), choose prompt or composition plan by instrumental and section-duration controls in the requested version.
- For [Lyria](https://aistudio.google.com/docs/music-generation), confirm text or image inputs and the duration limits of the requested clip or full-song endpoint.

## Combined audio

For native audio from a chat interface, check availability and current limits for stereo effects, room tone, instrumental music, scripted narration, timeline cues and mix changes. Never use that route for voice cloning, singing, lyrics, artist imitation or uploading or editing existing audio. Follow [take adoption](acquisition.md#take-adoption) for exports.
