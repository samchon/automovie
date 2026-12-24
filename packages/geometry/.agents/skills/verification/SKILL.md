---
name: verification
description: Verifies geometric laws, numerical certificates, query correctness, edits and measured cost independently.
---

# Geometry verification

- Test each [certified sign](../numerics/SKILL.md#certify-a-sign) against exact evaluation on adjacent binary64 values on both sides of its threshold, signed zeros, extreme exponents and collinear, coincident and tangent inputs.
- Reuse a rejected join's indices in a later join and require no surviving vertex, seam or extreme. Mirror a construction and require preserved winding and provenance.
- Rename the joints of a hierarchy and require the same values.
- Move a parent and require child placements and clearances to follow it. Change only appearance and require no geometry build.
