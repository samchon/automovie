---
name: ingest
description: Decodes external media, reports what it could not read and maps audio time.
---

# Media ingest

- Report an unsupported or malformed part as a finding with its location, and read the rest.
- Keep source units, axes, time base and channel targets with the decoded facts, and leave conversion to the compiler. Converting format-declared axes such as VRM 0.x facing or caller-stated BVH basis and length scale inside ingest is allowed only when reported in findings or recorded in reading options.
- Never guess a missing unit, such as BVH length. Use the caller's stated assumption or omit and name the affected part.
- Map a bone to a joint only by the format's declaration or by a caller-supplied mapping or naming convention. Never supply a hidden body default or global prefix strip; otherwise omit and name the affected part.
- Verify an adopted clip at an asymmetric pose, which exposes a repeated conversion or a reversed axis.
- Admit generated media as fixed bytes with their provenance, never as output AutoMovie can reproduce.
- [Bound sizes](../contracts/clauses.md#honest-findings) before allocation or iteration. Build test inputs directly from the format specification.
- Apply no delay correction to the WAVE decoder's resampled output. Phoneme boundaries in an admitted speech receipt stay in source samples after resampling, so supply both rates.
