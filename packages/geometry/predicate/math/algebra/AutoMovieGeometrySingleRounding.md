# src/math/algebra/AutoMovieGeometrySingleRounding.ts#AutoMovieGeometrySingleRounding.reach

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`reach` forwards coordinate scalars to `src/internal/single-rounding/singleRoundingReach.ts#singleRoundingReach`, returning the single-precision coordinate-magnitude bound. It owns shared single-rounding reach estimation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One scalar bound is requested; scans the supplied coordinates for their magnitude.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: The bound is coupled to the largest coordinate magnitude; the origin yields zero as documented.
- Numerical decisions: Deterministic binary64 scaling in `singleRoundingReach.ts` reproducing single-precision reach.
- Approximation: The result is a conservative reach bound for single-precision rounding rather than an exact error measurement; the same scene scale is judged alike.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true
