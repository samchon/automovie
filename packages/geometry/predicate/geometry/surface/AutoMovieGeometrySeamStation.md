# src/geometry/surface/AutoMovieGeometrySeamStation.ts#AutoMovieGeometrySeamStation.continuous

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`continuous`, `continueSeamStations`, `readLoftSeamCurvatures`, `readLoftSeamSlopes`, `AutoMovieGeometryStationHermite.flat`, `unflattenSectionFrame`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` carries only a dimensionless relative tolerance (`5e-3`); no declaration in the closure carries any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`continuous`, `continueSeamStations`, `readLoftSeamCurvatures`, `readLoftSeamSlopes`, `AutoMovieGeometryStationHermite.flat`, `unflattenSectionFrame`) was read in full. Method: solves multi-column natural cubic splines (Burden & Faires, `3! = 6`, `SPLINE_GAP_SHARE = 1e-6`, flat-frame tuple offsets `0..8`) for coefficients, lifts and framed planes while preserving `keep` and native-sourced layers, throwing on refusal findings such as kept layers lacking curvatures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/surface/AutoMovieGeometrySeamStation.test.ts` and `src/geometry/surface/AutoMovieGeometrySurfaceWave28.test.ts` across unrelated scales (`0.25`, `5`), framed and unframed chains, plus thrown refusal when a kept layer lacks curvatures.

- satisfied: true

# src/geometry/surface/AutoMovieGeometrySeamStation.ts#AutoMovieGeometrySeamStation.copy

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`copy`, `copySeamStation`, `AutoMovieGeometryStationHermite.flat`, `flattenSectionFrame`, `horizontal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `copy` (src/geometry/surface/AutoMovieGeometrySeamStation.ts:78) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`copy`, `copySeamStation`, `flattenSectionFrame`, `horizontal`) was read in full. Method: chain-rule station sign/scale reparameterization multiplying 1st derivatives by `factor` and 2nd derivatives by `factor^2`, flattening the frame (defaulting to the horizontal plane at `owner.y`), and throwing when `owner.curvatures` or `owner.frameSlopes` is missing. Holds no constants above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometrySeamStation.test.ts, '`AutoMovieGeometrySeamStation` is the station rule along a chain', calls `copy` through the public namespace across scales `1e-2`, `1`, `1e2`, factors `+1` and `-1`, unframed horizontal defaults, and missing-jet refusal.

- satisfied: true

# src/geometry/surface/AutoMovieGeometrySeamStation.ts#AutoMovieGeometrySeamStation.curvatures

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`curvatures`, `readLoftSeamCurvatures`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `curvatures` (src/geometry/surface/AutoMovieGeometrySeamStation.ts:41) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`curvatures`, `readLoftSeamCurvatures`) was read in full. Method: multi-column natural cubic spline tridiagonal system factored once by Thomas elimination (Burden & Faires *Numerical Analysis*), returning all-zero curvatures for `< 3` stations. Numeral `6` (`3!`) in `readLoftSeamCurvatures.ts:32` is the cubic spline divided-difference factor; there is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometrySeamStation.test.ts, '`AutoMovieGeometrySeamStation` is the station rule along a chain', calls `curvatures` through the public namespace across scales `1e-2`, `1`, `1e2` and `< 3` stations (`0`), verifying agreement with `AutoMovieGeometryNaturalSpline`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometrySeamStation.ts#AutoMovieGeometrySeamStation.slopes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`slopes`, `readLoftSeamSlopes`, `readLoftSeamCurvatures`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `slopes` (src/geometry/surface/AutoMovieGeometrySeamStation.ts:57) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`slopes`, `readLoftSeamSlopes`, `readLoftSeamCurvatures`) was read in full. Method: natural cubic spline knot first derivatives `secant -/+ h * (2 M_a + M_b) / 6` (Burden & Faires *Numerical Analysis*). Numeral `6` (`3!`) in `readLoftSeamSlopes.ts:25` comes from the cubic polynomial representation; there is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometrySeamStation.test.ts, '`AutoMovieGeometrySeamStation` is the station rule along a chain', calls `slopes` through the public namespace across scales `1e-2`, `1`, `1e2`, both default and supplied `M`, and 2-station secant cases.

- satisfied: true
