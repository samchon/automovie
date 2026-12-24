---
name: ingest
description: Decodes external media, reports what it could not read and maps audio time.
---

# Media ingest

## Read around faults

Read around an unsupported or malformed part, and report each such part as a finding with its location. End without a result only when nothing can be read. Bound sizes before allocation.

Build test inputs directly from the format specification.

## Interpret the source

Decode source facts before applying a policy. Keep source units, axes, time base and channel targets alongside their locations. Report missing metadata where it affects interpretation.

Assign a bone to a joint only from the format's declaration or the naming convention of the tool that wrote the file. Leave any other joint unassigned. For a use that needs one, take the caller's mapping, or leave out that part and name it.

Submit the decoded observations and the selected profile to the [compiler SDK](../../../../../.agents/skills/project/SKILL.md#compiler-ownership). Missing units require an explicit assumption. Without one, leave out the part that needs them and name it. Report each compiler conversion once, including reflected axes.

Verify the adopted clip at a known rest transform and an asymmetric pose to expose repeated conversion or a reversed axis.

## Map audio time

Apply no delay correction to the WAVE decoder's resampled output. Its sample `i` lies `i / outputRate` seconds into the source.

Phoneme boundaries in an admitted speech receipt stay in source samples after resampling. Supply both rates and check that the compiler maps these boundaries with the source rate.
