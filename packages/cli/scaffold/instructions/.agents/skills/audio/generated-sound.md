# Generated sound

<!-- @reference [Seedance task creation](https://docs.byteplus.com/en/docs/ModelArk/create-video-generation-task-api) and [Veo 3.1 capabilities](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate) distinguish native sound output from the ability to take audio as an input. -->

Check native sound output separately from audio input roles. Request commissioned lines, effects and ambience the endpoint can supply under [video prompts](../video/diffusion/prompts.md#sound).

If sound is outside scope, use the endpoint's mute option when available. Check the [delivered tracks](../production/project-context.md#the-delivery-profile).

When the model generates speech, allow time for the words, pauses and reaction. Check the speaker, wording and timing against the moving picture.

A description and seed can yield different voices across requests. Define each voice once in the [shared description](../video/diffusion/prompts.md#shared-description). Supply the user's accepted reference where speaker binding is supported.

[Listen](listening.md#listening-and-acceptance) for voice drift across cuts. Consider [performance conversion](diffusion/cloning.md#performance-conversion) only if it preserves the approved voice and delivery.

Keep usable native sound. For a failed cue, record whether to retake, repair locally or [source](acquisition.md) separate audio. [Sync any repair](../video/diffusion/finishing.md#partial-repair).
