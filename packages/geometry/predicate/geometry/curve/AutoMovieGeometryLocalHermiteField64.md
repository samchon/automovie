# src/geometry/curve/AutoMovieGeometryLocalHermiteField64.ts#AutoMovieGeometryLocalHermiteField64.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `prepareLocalHermiteField`, `prepareLocalHermiteStencil`, `readLocalHermitePathKnots`, `prepareBernsteinHermiteGrid`, `restrictBernsteinVector`, `evaluateBernsteinVector`, `differentiateBernsteinVector`, `locateSpan`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepare` (src/geometry/curve/AutoMovieGeometryLocalHermiteField64.ts:28) is decided solely by the supplied physical stations, open cubic Bezier paths and interpolation mode.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `prepareLocalHermiteField`, `prepareLocalHermiteStencil`, `readLocalHermitePathKnots`, `prepareBernsteinHermiteGrid`, `restrictBernsteinVector`, `evaluateBernsteinVector`, `differentiateBernsteinVector`, `locateSpan`) was read in full. Method: admits finite strictly increasing stations and normalized open cubic Bezier paths (`assertCurve64` `32`/`64` epsilon bounds, degree-3 `4` control points), preparing nonuniform quadratic or ruled linear stencils (`prepareLocalHermiteStencil`) and exact de Casteljau Bernstein restriction per cell. Invalid interpolation modes, non-increasing/non-finite stations, or out-of-range/non-integer interval indices throw explicit errors.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts` across unrelated scales (`0.5`, `4`) and rotated 3D axes in both `"quadratic"` and `"ruled"` modes, plus thrown refusals on `NaN` stations and `NaN`/fractional interval indices.

- satisfied: true
