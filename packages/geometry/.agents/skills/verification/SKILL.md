---
name: verification
description: Verifies geometric laws, numerical certificates, query correctness, edits and measured operation counts independently.
---

# Geometry verification

- Test each [certified sign](../numerics/SKILL.md#certify-a-sign) against exact evaluation on adjacent binary64 values on both sides of its threshold, signed zeros, extreme exponents and collinear, coincident and tangent inputs.
- Reuse a rejected join's indices in a later join and require no surviving vertex, seam or extreme. Mirror a construction and require preserved winding and provenance.
- When carrying a mesh to another surface, test unchanged connectivity, a new crossing and a lost crossing. Measure the surface residual at the returned vertices. Check both vertex normals and face winding against the target surface independently.
- Rename the joints of a hierarchy and require the same values.
- Move a parent and require child placements and clearances to follow it. Change only appearance and require zero geometry builds; change only mass and require mass-independent shapes to remain untouched.
- Prove query, solver and representation bounds with permanent [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) under [measurement rules](../../../../../.agents/skills/optimization/measurement.md#judge-the-change): count node visits, primitive and basis evaluations, exact-predicate calls, allocations and stored entries at N and 2N, include a control that fails on the unoptimized path, verify zero cache state across requests, and report any unverified time gain as not proven.
