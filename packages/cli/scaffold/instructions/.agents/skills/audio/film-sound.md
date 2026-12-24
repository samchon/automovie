# Film sound

## Sound from the video model

<!-- @reference [Seedance task creation](https://docs.byteplus.com/en/docs/ModelArk/create-video-generation-task-api) and [Veo 3.1 capabilities](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate) distinguish native sound output from the ability to take audio as an input. -->

For a generated film, request the commissioned lines, effects and ambience the endpoint can supply under [video prompts](../video/diffusion/prompts.md#sound), and check native output separately from audio input. If sound is outside scope, use the endpoint's mute option.

When the model generates speech, allow time for the words, pauses and reaction, and check speaker, wording and timing against the moving picture. A description and seed can yield different voices across requests. Define each voice once in the [shared description](../video/diffusion/prompts.md#shared-description), supply the user's accepted reference where speaker binding is supported, and listen for drift across cuts.

Keep usable native sound. For a failed cue, record whether to retake, repair locally or [source](acquisition.md) separate audio, and [sync any repair](../video/diffusion/finishing.md#partial-repair).

## Effects

Match the event, material, action, intensity, distance and space with recorded sound, Foley or generation. Keep close effects separate from ambience and speech.

[Freesound](https://freesound.org/) and [OpenGameArt](https://opengameart.org/) list terms per asset. Check raw-file redistribution for [CC0](https://creativecommons.org/publicdomain/zero/1.0/) assets and attribution for [CC BY](https://creativecommons.org/licenses/by/4.0/) assets. Record Foley when the required material or movement is missing, in isolated variations that differ in intensity and perspective. For generation, choose an [effects model](models.md#effects-and-ambience) and audition a short result before expanding.

Use dry takes when building the acoustic space in the mix. Set measured onsets, preserve useful decay, and match gain, pan and room sound to the scene. Where sounds mask a required cue, reduce the overlap or duck the competing material.

## Across cuts

<!-- @reference [Vimeo's guide to film cuts](https://vimeo.com/blog/post/guide-to-film-cuts) on J-cuts and L-cuts. -->

When sound drives a reveal or response, track when the character hears it, when the audience hears it and when its source appears, and check that order in the delivered cut.

For a continuous space, carry its ambience across cuts. Keep usable take audio and replace or bridge a discontinuity only where the edit calls for it.

## Separation

<!-- @reference [Sound Demixing Challenge 2023](https://arxiv.org/html/2308.06981v4) evaluates film stems. [AudioShake](https://www.audioshake.ai/products/dialogue-music-effects-separation) is a commercial implementation. -->

Keep dialogue, music and effects on separate tracks. If a mixed take needs separate tracks or a replacement line or bed, isolate the material before remixing. Choose a separator that:

- preserves dialogue, music and effects as separate stems, because voice-only extraction loses the bed
- handles effects reliably on real film mixes, beyond tests on synthetic ones
- gives stems that sum to the original mix at the original level
- has code and weights that permit commercial use
- supports the film's sample rate and channels

Test it on the affected take, and listen for lost expression, residual sound and damage to the bed.

## Loudness

Use the agreed release specification, such as [EBU R 128](https://tech.ebu.ch/publications/r128), and ask the user if it is unsettled. Record the integrated loudness target, tolerance, measurement scope and true-peak limit in the [delivery profile](../production/project-context.md#the-delivery-profile).

Measure loudness and true peak on the decoded mix under [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770), gated on dialogue when required. [Listen](listening.md) for the intelligibility and masking the beat requires.
