# Corrections

Report each finding once from the operation that detected it. Classify it as a warning only if the requested result remains usable.

Give the author the editable input path and the authored value or measurement. Explain why it missed the required condition and give a correction, such as a range with its unit.

Include the subject, [action occurrence](../domains/identity.md), time and witness point when known.

Keep execution counters and routine storage telemetry separate from findings. Warn when storage discards [damaged or refused rows or bytes](../../../../compiler/.agents/skills/incremental/findings.md), even after a successful rebuild.
