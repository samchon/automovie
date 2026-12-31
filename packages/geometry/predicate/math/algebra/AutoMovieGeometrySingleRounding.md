# src/math/algebra/AutoMovieGeometrySingleRounding.ts#AutoMovieGeometrySingleRounding.reach

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns estimating the display-precision single-rounding position bound (`singleRoundingReach`) in `src/internal/single-rounding/singleRoundingReach.ts` so Geometry, Render, and Physics share one scale-proportional single-precision tolerance for touch and contact judgements at arbitrary scene sizes without caller-specific rules. Earlier checks verified scale homogeneity `2^-20..2^20`, sign symmetry, origin `0`, and 16-turn `Math.fround` containment in `src/math/algebra/AutoMovieGeometrySingleRounding.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; scans the supplied coordinates once in a zero-allocation loop to compute only the single scalar bound.
- Shape construction: Reviewed and inapplicable; scalar error bound only.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (`SHARE * max_i |c_i|`, `SHARE = 64 / 2^24`).
- Numerical decisions: Reviewed and applied in `src/internal/single-rounding/singleRoundingReach.ts` (earlier result `58/58`): uses upward-rounded `gamma64` including subnormal handling so reach bounds never understate binary64 rounding error (`AutoMovieGeometrySingleRounding.test.ts`).
- Approximation: Reviewed and applied; conservative upward rounding bound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; direct zero-allocation linear scan over rest parameters builds no spatial, loft, winding, or skin index (`AutoMovieGeometrySingleRounding.test.ts`). Firsthand source audit of `AutoMovieGeometrySingleRounding.ts` and `singleRoundingReach.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
