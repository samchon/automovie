# src/geometry/surface/IAutoMovieBicubicAtlasRegistry64.ts#IAutoMovieBicubicAtlasRegistry64.IResult.comparePhase

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieBicubicAtlasRegistry64.IResult.comparePhase` is the phase-comparison callback stored in the atlas registry result and supplied by boundary/registry preparation in `src/internal/curve/engineCurve/bicubicAtlasRegistry64.ts` and `engineCanonicalBoundary64/*`. It compares admitted normalized phase records, ordering distinct dyadic keys and returning -1, 0 or 1. It owns phase ordering in the shared atlas contract and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the three-way ordering of two admitted phase records is requested; comparison is constant-time on canonical dyadic keys.
- Shape construction: Inapplicable; ordering metadata only.
- Spatial queries: Inapplicable; direct key comparison.
- Coupling: The comparator is coupled to canonical dyadic decoding/encoding (`engineCanonicalBoundary64/compare.ts`, `decodeDyadic.ts`) so distinct dyadic keys order equal-rounded numeric values deterministically; callers supply already-admitted phases.
- Numerical decisions: Exact dyadic key comparison rather than rounded numeric equality; returns -1/0/1 per canonical key order.
- Approximation: No approximation; phase ordering is exact over admitted dyadic keys.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The comparator is stored once on the registry result and reused for all phase ordering within the emission; explicit field, no global cache.
- satisfied: true
