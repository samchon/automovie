---
name: ingest
description: Decodes external media, reports what it could not read and maps audio time.
---

# Media ingest

- Read around an unsupported or malformed part, and report it as a finding with its location. End without a result only when nothing can be read.
- Keep source units, axes, time base and channel targets with the decoded facts, and leave conversion to the compiler.
- Never guess a unit the format leaves out, such as a BVH length. Take the caller's stated assumption, or leave out the part that needs it and name it.
- Assign a bone to a joint only from the format's declaration, the naming convention of the tool that wrote the file or the caller's mapping. Otherwise leave out that part and name it.
- Verify an adopted clip at an asymmetric pose, which exposes a repeated conversion or a reversed axis.
- Admit generated media as fixed bytes with their provenance, never as output AutoMovie can reproduce.
- Bound sizes before allocation, and build test inputs directly from the format specification.
- Apply no delay correction to the WAVE decoder's resampled output. Phoneme boundaries in an admitted speech receipt stay in source samples after resampling, so supply both rates.
