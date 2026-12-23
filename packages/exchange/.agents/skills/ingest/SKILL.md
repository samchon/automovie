---
name: ingest
description: Decodes media observations and verifies compiler adoption and audio timing.
---

# Media ingest

## Adopt a model or clip

### Decode

Decode source facts before applying a policy. Keep source units, axes, time base and channel targets alongside their locations. Report missing metadata where it affects interpretation.

### Identify joints

Assign a bone to a joint only from the format's declaration or the naming convention of the tool that wrote the file. Leave any other joint unassigned. Require the caller's mapping for a use that needs one, or refuse that use.

### Select a conversion policy

Submit decoded observations and the selected profile to the [compiler SDK](../../../../../.agents/skills/project/SKILL.md#compiler-ownership). The profile names accepted conventions and permitted conversions. Missing units require an explicit assumption or a refusal of the affected use. Report each compiler conversion once, including reflected axes.

### Verify the adopted result

Request only the intended result. A readable skeleton can support a clip while the mesh remains unevaluated. Verify the adopted clip at a known rest transform and an asymmetric pose to expose repeated conversion or a reversed axis.

## Map audio time

Apply no delay correction to the WAVE decoder's resampled output. Its sample `i` lies `i / outputRate` seconds into the source.

Phoneme boundaries in an admitted speech receipt stay in source samples after resampling. Supply both rates and check that the compiler maps these boundaries with the source rate.
