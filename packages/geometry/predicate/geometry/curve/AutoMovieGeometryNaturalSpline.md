# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `createNaturalSpline`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:25) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `createNaturalSpline`) was read in full. Method: natural cubic spline tridiagonal system solved by Thomas elimination (`src/internal/curve-interpolation/createNaturalSpline.ts`, citing Burden and Faires *Numerical Analysis*), with `< 2` knot zero-curvature output and duplicate-knot non-finite behavior stated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `create` (src/geometry/surface/AutoMovieGeometrySeamStation.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:25 and name it here.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.derivative

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `derivative` holds 6 declarations (115 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:53 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `derivative` holds 6 declarations (115 lines) and was not read in full. 1 of 6 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/curve-interpolation/naturalSplineSpanSlope.ts:11). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `derivative` (src/geometry/surface/AutoMovieGeometrySeamStation.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:53 and name it here.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.evaluate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `evaluate` holds 6 declarations (119 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:36 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `evaluate` holds 6 declarations (119 lines) and was not read in full. 1 of 6 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/curve-interpolation/readNaturalSplineValue.ts:36). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `evaluate` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve-interpolation/evaluateNaturalSpline.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:36 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.jerk

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `jerk` holds 4 declarations (83 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:77 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `jerk` holds 4 declarations (83 lines) and was not read in full. 1 of 4 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `jerk` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve-interpolation/readNaturalSplineJerk.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:77 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.periodic

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `periodic` holds 59 declarations (896 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:98 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `periodic` holds 59 declarations (896 lines) and was not read in full. 3 of 59 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/periodic-cubic/createPeriodicCubic.ts:25), `64` (src/internal/periodic-cubic/createPeriodicCubic.ts:28), `4` (src/internal/periodic-cubic/createPeriodicCubic.ts:31), `7` (src/internal/periodic-cubic/periodicCubicAllowance.ts:26) (63 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `periodic` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:98 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `read` holds 7 declarations (181 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:61 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `read` holds 7 declarations (181 lines) and was not read in full. 1 of 7 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/curve-interpolation/readNaturalSpline.ts:35). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `read` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve-interpolation/readNaturalSpline.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:61 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
