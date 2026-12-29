---
name: ingest
description: Decodes external media, reports what it could not read and maps audio time.
---

# Media ingest

- Report an unsupported or malformed part as a finding with its location, and read the rest.
- Keep source units, axes, time base and channel targets with the decoded facts, and leave conversion to the compiler. Converting format-declared axes such as VRM 0.x facing or caller-stated BVH basis and length scale inside ingest is allowed only when reported in findings or recorded in reading options.
- Never guess a missing unit, such as BVH length. Use the caller's stated assumption or omit and name the affected part.
- Preserve bone roles declared by the format as source data. Bind a bone to a target joint only through the caller's mapping. Omit and report each missing or ambiguous binding.
- Use only a caller-supplied naming convention to resolve aliases or strip prefixes. Leave proposed pairs unbound until the caller confirms them. Never assume a default body or guess a joint from a name.
- Verify an adopted clip at an asymmetric pose, which exposes a repeated conversion or a reversed axis.
- Admit generated media as fixed bytes with their provenance, never as output AutoMovie can reproduce.
- Bound sizes before allocation or iteration. Build test inputs directly from the format specification.
- Read and allocate only requested frames, tracks and streams. Keep borrowed bytes intact. Index headers, tables, frame offsets and node maps once per call or caller-held reader. Reuse decoded data and avoid copies and resampling for matching rates and formats. Release temporary buffers before returning.
- Apply no delay correction to the WAVE decoder's resampled output. Phoneme boundaries in an admitted speech receipt stay in source samples after resampling, so supply both rates.
