---
name: verification
description: Verifies geometric laws, numerical certificates, query correctness and measured cost independently.
---

# Geometry verification

Verify every geometric, numerical and planning service from independent mathematical truth and measured cost, never by identity with an earlier implementation or a consumer's sample alone. Follow [unit tests](../../../../../.agents/skills/development/testing/unit.md) for test structure and [measurement](../../../../../.agents/skills/optimization/measurement.md) for timing claims.

## Independent correctness

- Derive expected positions, normals, volumes, mass moments, clearances and root counts independently from closed forms, conservation laws or exact arithmetic.
- Test numerical predicates on adjacent binary64 values on both sides of each threshold, signed zeros, extreme exponents and degenerate inputs such as collinear, coincident and tangent configurations under [certification](../numerics/certification.md).
- Verify that joins, trims, reflections and compaction preserve winding, orientation, chart provenance and exact extrema on published rows, and that a rejected branch leaves no residue.
- Verify spatial queries on both separated and penetrating pairs, including witnesses, support planes and undecided reports when a search cannot certify clearance.
- Test model and environment admission against boundary dimensions, coupled constraints, missing references and impossible placements, asserting located findings and refusal order.

## Work counts and measured performance

- Pair every query or construction optimization with deterministic [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) covering skipped branches, unchanged repeats and edits that must invalidate dependent work.
- Separate preparation cost from per-query or per-placement cost, and count broadphase screens, narrowphase tests, hierarchy refits and rebuilds on real callers.
- Compare cold full builds, selected reads, repeated reads and incremental edits under [edits and cost](../compiler/edits.md) and matched single-stage trials before claiming a runtime or memory gain.
- Never relax a geometric error budget, chord bound or certification threshold to pass a timing target.
