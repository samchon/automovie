---
name: ingest
description: Decodes external media, reports what it could not read and maps audio time.
---

# Media ingest

- Report an unsupported or malformed part as a finding with its location, and read the rest.
- Keep source units, axes, time base and channel targets with the decoded facts, and leave conversion to the compiler.
- Never guess a missing unit, such as BVH length. Use the caller's stated assumption or omit and name the affected part.
- Map a bone to a joint only by the format's declaration, the writing tool's naming convention or the caller's mapping. Otherwise omit and name the affected part.
- Verify an adopted clip at an asymmetric pose, which exposes a repeated conversion or a reversed axis.
- Admit generated media as fixed bytes with their provenance, never as output AutoMovie can reproduce.
- [Bound sizes](../contracts/clauses.md#honest-findings) before allocation or iteration. Build test inputs directly from the format specification.
- Apply no delay correction to the WAVE decoder's resampled output. Phoneme boundaries in an admitted speech receipt stay in source samples after resampling, so supply both rates.
