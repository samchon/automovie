# src/geometry/loft/AutoMovieGeometryViewLoft.ts#AutoMovieGeometryViewLoft.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `AutoMovieGeometryLoftViewSource.create`, `AutoMovieGeometryLoftContract.splineGap`, `AutoMovieGeometryViewSection`, `AutoMovieGeometryViewChain`, `AutoMovieGeometrySplineCurve`, `solidChainSurface`, `continueSeamStations`, `smootherstep`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` carries only a dimensionless relative tolerance (`5e-3`); no declaration in the closure carries any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `AutoMovieGeometryLoftViewSource.create`, `AutoMovieGeometryLoftContract.splineGap`, `AutoMovieGeometryViewSection`, `AutoMovieGeometryViewChain`, `AutoMovieGeometrySplineCurve`, `solidChainSurface`, `continueSeamStations`, `smootherstep`) was read in full. Method: validates `order >= 8` divisible by `4` and finite strictly increasing stations above `splineGap`, builds direct conic/quarter sections and periodic cubic B-spline compatibility layers with Perlin quintic `smootherstep` (`10`, `15`, `6`) blending and C2 station continuation (`continueSeamStations`), returning `{ chain: null, surface: null, diagnostics }` on any broken input or section premise.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftWave28.test.ts` across unrelated scales (`0.5`, `3`), plus `{ chain: null }` refusals on unsupported `order = 6` and non-finite `Infinity` station bounds.

- satisfied: true
