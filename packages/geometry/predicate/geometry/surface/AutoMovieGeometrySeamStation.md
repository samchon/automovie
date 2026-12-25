# src/geometry/surface/AutoMovieGeometrySeamStation.ts#AutoMovieGeometrySeamStation.continuous

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `continuous` holds 188 declarations (3345 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `continuous` holds 188 declarations (3345 lines) and was not read in full. 9 of 188 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/loft/loftSeamSpline/readLoftSeamCurvatures.ts:32), `1e-6` (src/internal/loft/engineLoftContract/SPLINE_GAP_SHARE.ts:2), `4` (src/internal/station-hermite/unflattenSectionFrame.ts:9), `5` (src/internal/station-hermite/unflattenSectionFrame.ts:9) (121 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `continuous` (src/geometry/surface/AutoMovieGeometrySeamStation.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/surface/AutoMovieGeometrySeamStation.ts:100 and name it here.

- satisfied: false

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
