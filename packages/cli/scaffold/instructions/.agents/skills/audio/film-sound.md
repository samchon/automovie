# Film sound

## Sound from the video model

<!-- @reference [Seedance task creation](https://docs.byteplus.com/en/docs/ModelArk/create-video-generation-task-api) and [Veo 3.1 capabilities](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/veo/3-1-generate) distinguish native sound output from the ability to take audio as an input. -->

For generated films, request commissioned lines, effects and ambience the endpoint supports under [video prompts](../video/diffusion/prompts.md#sound) (native sound output and audio input are separate capabilities); mute the endpoint if sound is out of scope.

When the model generates speech, allow time for words, pauses and reactions. Define each voice once in the [shared description](../video/diffusion/prompts.md#shared-description), supply the accepted speaker reference where supported and listen for drift across cuts. Keep usable native sound; for failed cues, record whether to retake, repair locally or [source](acquisition.md) separate audio, and [sync any repair](../video/diffusion/finishing.md#partial-repair).

## Effects

Match event, material, action, intensity, distance and space via recordings, Foley or an [effects model](models.md#effects-and-ambience) (auditioning short results first). Use dry takes when mixing acoustic space, keep close effects, ambience, dialogue and music on separate tracks and lower tracks masking required cues.

## Across cuts

Where sound drives a reveal or reaction, verify in the delivered cut when the character hears it, when the audience hears it and when its source appears. Carry room ambience across cuts within one continuous space.

## Separation

<!-- @reference [Sound Demixing Challenge 2023](https://arxiv.org/html/2308.06981v4) evaluates film stems. [AudioShake](https://www.audioshake.ai/products/dialogue-music-effects-separation) is a commercial implementation. -->

When a mixed take needs separate tracks or replacement dialogue, choose a commercially licensed separator matching film sample rate and channels that separates dialogue, music and effects (not voice alone), handles real film effects and sums cleanly back to the original mix. Test it on the take for lost expression, bleed and bed damage.

## Loudness

Follow the agreed release spec (such as [EBU R 128](https://tech.ebu.ch/publications/r128)), ask the user if open and record it in the [delivery profile](../production/project-context.md#the-delivery-profile). Measure decoded-mix loudness and true peak under [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770), dialogue-gated when required.
