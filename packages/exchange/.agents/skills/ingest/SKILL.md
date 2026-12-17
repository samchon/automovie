---
name: ingest
description: Separates source observations from import decisions and prepares media for independent reads.
---

# Media ingest

## Adopt a model or clip

### Decode

Decode source facts before applying a policy. Keep source units, axes, time base and channel targets alongside their locations. Report missing metadata where it affects interpretation.

### Select a conversion policy

Select a profile that names the accepted conventions and permitted conversions. Resolve a missing unit through an explicit assumption or refuse the affected use. Record each conversion once, including any reflected axes.

### Verify the adopted result

Construct only the requested result from accepted facts. A readable skeleton can support a clip while the mesh remains unevaluated. Verify the adopted clip at a known rest transform and an asymmetric pose to expose repeated conversion or a reversed axis.

## Map audio time

The WAVE decoder's resampler adds no delay. Output sample `i` lies `i / outputRate` seconds into the source, so apply no delay correction.

Phoneme boundaries in an admitted speech receipt stay in source samples after resampling. Convert them to seconds with the source rate, never the output rate.

## Prepare audio cues

Compute each requested track once per recording revision, channel mix, sample rate and analysis window. Keep the window origin and hop in samples.

Define interpolation and behavior at uncovered ends. Compare an impulse near a window boundary in forward, reverse and direct reads. Its cue time must survive a change in video frame rate.
