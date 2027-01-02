# src/geometry/curve/AutoMovieGeometryLocalHermiteField64.ts#AutoMovieGeometryLocalHermiteField64.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepare` forwards stations, paths and interpolation mode to `src/internal/local-hermite-field/prepareLocalHermiteField.ts#prepareLocalHermiteField`, admitting continuous open cubic paths and preparing physical derivative weights and cell controls. It owns shared local Hermite field preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a prepared field with station derivatives and cell controls; work is one stencil pass over stations/paths, including `prepareLocalHermiteStencil.ts` and `readLocalHermitePathKnots.ts`.
- Shape construction: Cell controls are built from the supplied cubic paths and station derivatives; interior quadratic stencil and endpoint rules preserve station positions and physical `dP/ds`, while ruled mode blends only two incident paths (C0 stations), as documented.
- Spatial queries: Inapplicable; the field is a parametric representation, not a spatial index.
- Coupling: Station spacing, derivative stencil and path correspondence are coupled because the nonuniform quadratic stencil requires matching normalized charts; spacing/derivative overflow is rejected at preparation or read time.
- Numerical decisions: Binary64 weight computation and control construction in `prepareLocalHermiteField.ts`; out-of-binary64 spacing throws during preparation and derivative/control overflow throws when read.
- Approximation: No approximation of paths beyond the declared Hermite/ruled interpolation; the field preserves positions and physical derivatives and makes no monotonicity/injectivity claim, with source corners reproduced exactly by path controls.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The prepared field owns its station/path snapshots and derivative weights, so repeated reads do not rebuild the stencil or re-admit paths. No global or hidden cache exists; invalidation is by replacing the prepared field.
- satisfied: true
