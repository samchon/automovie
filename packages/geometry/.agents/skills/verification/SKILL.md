---
name: verification
description: Verifies geometric laws, numerical certificates, query correctness, edits and measured cost independently.
---

# Geometry verification

- Test each operator against an analytic oracle, including its declared continuity at joins.
- Test each [certified sign](../numerics/SKILL.md#certify-a-sign) on adjacent binary64 values on both sides of its threshold, signed zeros, extreme exponents and collinear, coincident and tangent inputs, against exact evaluation.
- Reuse a rejected join's indices in a later join and require no surviving vertex, seam or extreme. Mirror a construction and require preserved winding and provenance.
- Rename the joints of a hierarchy and require the same values.
- Test spatial queries on separated, touching and penetrating pairs, a degenerate simplex and a search that does not converge.
- Test layouts on boundary dimensions, coupled constraints, missing references and impossible placements, and require the rest of the model beside each finding.
- Move a parent and require child placements and clearances to follow it. Change only appearance and require no geometry build.
