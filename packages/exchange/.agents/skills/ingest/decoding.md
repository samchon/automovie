# Decode media

Keep source units, axes, time base and channel targets with the decoded data. Let the compiler map these data to the target rig and timeline.

Apply only format-declared coordinate conversions or caller-stated basis and length scale inside ingest, and record each conversion in reading options or findings.

Use only the caller's stated assumption for a missing unit. Without one, omit the affected part and identify it in a finding.

Admit generated media as fixed bytes with their origin records. Never claim AutoMovie can regenerate them.

## Limit reads

Bound sizes before allocation or iteration and state what returns when a limit stops work. Read and allocate only the requested frames, tracks and streams.

Index headers, tables, frame offsets and node maps once per call or caller-held reader. Reuse decoded data and avoid intermediate copies.

Skip audio resampling when source and output rates match.

Leave borrowed bytes intact. Give the caller independent storage for owned results even when the formats match. Release temporary buffers before returning.

## Check partial results

Locate each unsupported, malformed or format-forbidden part in a finding and continue decoding the rest. Refuse only when nothing usable remains.

Build test inputs directly from the format specification.
