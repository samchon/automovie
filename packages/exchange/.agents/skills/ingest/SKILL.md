---
name: ingest
description: Decodes external media, reports what it could not read and maps audio time.
---

# Media ingest

Read around an unsupported or malformed part, and report each such part as a finding with its location. End without a result only when nothing can be read. Bound sizes before allocation. Build test inputs directly from the format specification.

Keep source units, axes, time base and channel targets with the decoded facts, and leave conversion to the compiler. Missing units require an explicit assumption. Without one, leave out the part that needs them and name it. Verify an adopted clip at an asymmetric pose, which exposes a repeated conversion or a reversed axis.

Assign a bone to a joint only from the format's declaration or the naming convention of the tool that wrote the file. For any other joint, take the caller's mapping, or leave out that part and name it.

Admit generated media as fixed bytes with their provenance, never as output that AutoMovie can reproduce.

Apply no delay correction to the WAVE decoder's resampled output. Phoneme boundaries in an admitted speech receipt stay in source samples after resampling, so supply both rates.
