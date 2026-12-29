# Decode media

Keep source units, axes, time base and channel targets with the decoded data. Let the compiler map these data to the target rig and timeline.

When importing model or motion coordinates, apply only format-declared axes such as VRM 0.x facing or the caller's BVH basis and length scale. Record each conversion in the reading options or findings.

Use only the caller's stated assumption for a missing unit. Without one, omit the affected part and identify it in a finding.

Admit generated media as fixed bytes with their provenance. Do not claim that AutoMovie can reproduce them.

## Limit reads

Bound sizes before allocation or iteration. Read and allocate only the requested frames, tracks and streams.

Index headers, tables, frame offsets and node maps once per call or caller-held reader. Reuse decoded data and avoid intermediate copies. Skip resampling when rates match.

Leave borrowed bytes intact. Give the caller independent storage for owned results even when the formats match. Release temporary buffers before returning.

## Check partial results

Locate each unsupported or malformed part in a finding and continue decoding the rest. Refuse only when nothing usable remains.

Build test inputs directly from the format specification.
