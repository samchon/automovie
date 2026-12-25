# src/geometry/solid/AutoMovieGeometrySolidSharedCurve.ts#AutoMovieGeometrySolidSharedCurve.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `solidSharedCurveCreate`, `solidIntersectionTraceAtlas`, `solidDomainJet`, `solidDomainJet1`, `solidSurfacePoint`, `acosBinary64`, `positiveModulo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/solid/AutoMovieGeometrySolidSharedCurve.ts:62) is decided solely by the supplied surfaces, declared host-chart loop, count, tolerance and grazing threshold.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `solidSharedCurveCreate`, `solidIntersectionTraceAtlas`, `solidDomainJet`, `solidDomainJet1`, `solidSurfacePoint`, `acosBinary64`, `positiveModulo`) was read in full. Method: lifts a declared C2 host-chart loop onto the host surface, projects each sample to its part foot via Newton (`SOLID_SHARED_CURVE_STEPS`, `SOLID_SHARED_CURVE_ROUNDING = 1e-12`, grid seed `SOLID_SHARED_CURVE_GRID`), verifies `count >= 8`, gap `<= tolerance`, closure within `10 * tolerance`, nonzero enclosed chart area, and consistent part side (`level: 6` diagnostics). Any broken premise or invalid face/count/tolerance returns `{ shared: null, diagnostics }`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidOperations.test.ts` on cylinder-plane shared circles across unrelated scales (`0.5`, `2.5`) and rotated 3D axes (including `curve.at` and `arc`), plus `{ shared: null }` refusals for out-of-range face index and `NaN` count.

- satisfied: true
