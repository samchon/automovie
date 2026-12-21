---
name: verification
description: Verifies geometric laws, numerical certificates, query correctness, edits and measured cost independently.
---

# Geometry verification

Follow [unit tests](../../../../../.agents/skills/development/testing/unit.md) for test structure and [measurement](../../../../../.agents/skills/optimization/measurement.md) for timing claims.

## Independent correctness

- Derive expected positions, normals, volumes, mass moments, clearances and root counts under [expectations](../../../../../.agents/skills/development/testing/unit.md#expectations).
- Test each operator against an analytic oracle, including its declared continuity at joins.
- Verify the metaball field operation on an isolated ball of strength 8 whose support radius is `Math.SQRT2 * surfaceRadius`. Require density 8 at the centre, density one at `surfaceRadius` and zero density from the support radius outward.
- Test numerical predicates on adjacent binary64 values on both sides of each threshold, signed zeros, extreme exponents and degenerate inputs such as collinear, coincident and tangent configurations.
- Compare each predicate with exact dyadic evaluation or exhaustive small cases.
- Reuse a rejected join's indices in a later join and require no surviving vertex, seam or extreme. Mirror a construction and require preserved winding, orientation and chart provenance.
- Test spatial queries on separated and penetrating pairs, a degenerate simplex and an exhausted search.
- Test model and environment admission against boundary dimensions, coupled constraints, missing references and impossible placements.
- Move a parent without changing the model. Require child placements and clearances to follow it and findings to disappear when the obstruction leaves.
- Relocate a solid and compare each consumer's rebuilt result. The weight used in a normalization can stay equal while the first moment changes.

## Edits and cost

- Compare fresh and reused results for the same requests in different orders.
- Switch layouts and undo the edit.
- Change only appearance. Require no geometry build when shape is independent.
- Send the same measurements through the consumer's serialization path and require reuse. Then edit a nested measurement in place and require the earlier view to stay intact.
- Count broadphase screens, narrowphase tests, hierarchy refits and rebuilds in [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) on real callers, separating preparation from per-query and per-placement work.
- Trace unexpected full builds to their compiler queries. Preview timings cannot establish delivery savings.
