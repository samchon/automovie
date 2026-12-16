---
name: ingest
description: Separates source observations from import decisions and prepares media for independent reads.
---

# Media ingest

## Adopt a model or clip

Decode source facts before applying a policy. Keep source units, axes, time base and channel targets alongside their locations. Report missing metadata where it affects interpretation.

Select a profile that names the accepted conventions and permitted conversions. Resolve a missing unit through an explicit assumption or refuse the affected use. Record each conversion once, including any reflected axes.

Construct only the requested result from accepted facts. A readable skeleton can support a clip while the mesh remains unevaluated. Verify the adopted clip at a known rest transform and an asymmetric pose to expose repeated conversion or a reversed axis.

## Prepare audio cues

For repeated queries on recorded audio, compute each requested feature track once per source revision, channel mix, sample rate and analysis window. Record the window's time origin and hop in samples. Compensate for resampling delay once when mapping source time to the track.

Read the prepared track at the requested time. Specify how to interpolate between windows and handle uncovered ends. Compare an isolated impulse near a window boundary in forward, reverse and direct reads. A change in video frame rate must preserve its cue time.
