---
name: ingest
description: Decodes media observations and verifies compiler adoption and audio timing.
---

# Media ingest

## Adopt a model or clip

### Decode

Decode source facts before applying a policy. Keep source units, axes, time base and channel targets alongside their locations. Report missing metadata where it affects interpretation.

### Select a conversion policy

Submit decoded observations and the selected profile to the [compiler SDK](../../../../../.agents/skills/project/SKILL.md#compiler-ownership). The profile names accepted conventions and permitted conversions. Missing units require an explicit assumption or a refusal of the affected use. Report each compiler conversion once, including reflected axes.

### Verify the adopted result

Request only the intended result. A readable skeleton can support a clip while the mesh remains unevaluated. Verify the adopted clip at a known rest transform and an asymmetric pose to expose repeated conversion or a reversed axis.

## Map audio time

The WAVE decoder's resampler adds no delay. Output sample `i` lies `i / outputRate` seconds into the source, so apply no delay correction.

Phoneme boundaries in an admitted speech receipt stay in source samples after resampling. Supply both rates and check that the compiler maps these boundaries with the source rate.

## Prepare audio cues

Request tracks with the recording revision, channel mix, sample rate and analysis window. Keep the window origin and hop in samples. The compiler prepares and shares each track across reads.

Verify the compiler's interpolation and behavior at uncovered ends. Compare an impulse near a window boundary in forward, reverse and direct reads. Its cue time must survive a change in video frame rate.
