# Film sound

## Sound from the video model

<!-- @reference [Seedance task creation](https://docs.byteplus.com/en/docs/ModelArk/create-video-generation-task-api) and [Veo 3.1 capabilities](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate) distinguish native sound output from the ability to take audio as an input. -->

For generated films, request supported lines, effects and ambience under [video prompts](../video/diffusion/prompts.md#sound) as commissioned. Check native sound output separately from audio input. Mute the endpoint if sound is out of scope.

For generated speech, allow time for words, pauses and reactions. Define each voice once in the [shared description](../video/diffusion/prompts.md#shared-description). Supply the accepted speaker reference where supported and listen for drift across cuts.

Keep usable native sound. For failed cues, record whether to retake, repair locally or [source](acquisition.md) separate audio. [Sync any repair](../video/diffusion/finishing.md#partial-repair).

## Effects

Match event, material, action, intensity, distance and space with recordings, Foley or an [effects model](models.md#effects-and-ambience). Audition short results first.

Use dry takes when mixing acoustic space. Separate close effects, ambience, dialogue and music into tracks. Lower tracks masking required cues.

## Across cuts

Where sound drives a reveal or reaction, verify in the delivered cut when the character hears it, when the audience hears it and when its source appears. Carry room ambience across cuts within one continuous space.

## Separation

<!-- @reference [Sound Demixing Challenge 2023](https://arxiv.org/html/2308.06981v4) evaluates film stems. [AudioShake](https://www.audioshake.ai/products/dialogue-music-effects-separation) is a commercial implementation. -->

When a mixed take needs separate tracks or replacement dialogue, choose a commercially licensed separator for film effects that matches the film's sample rate and channels.

Test the separator on the take. Check that the dialogue, music and effects stems sum cleanly to the original mix. Listen for lost expression, bleed and damage to background sound.

## Loudness

Follow the agreed release specification (such as [EBU R 128](https://tech.ebu.ch/publications/r128)). Record it in the [delivery profile](../production/project-context.md#the-delivery-profile). Ask the user if none is agreed.

Measure loudness and true peak on the decoded mix under [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770). Apply dialogue gating when required.
