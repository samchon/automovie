# src/geometry/curve/AutoMovieGeometrySplineCurve.ts#AutoMovieGeometrySplineCurve.evaluate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `evaluate` holds 3 declarations (81 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometrySplineCurve.ts:46 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `evaluate` holds 3 declarations (81 lines) and was not read in full. 0 of 3 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/periodic-bspline/evaluatePeriodicBSpline.ts:19), `4` (src/internal/periodic-bspline/evaluatePeriodicBSpline.ts:20). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `evaluate` (src/internal/surface-frame/engineLoftJet/fill.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/curve/AutoMovieGeometrySplineCurve.ts:46 and name it here.

- satisfied: false

# src/geometry/curve/AutoMovieGeometrySplineCurve.ts#AutoMovieGeometrySplineCurve.interpolate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `interpolate` holds 41 declarations (422 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometrySplineCurve.ts:66 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `interpolate` holds 41 declarations (422 lines) and was not read in full. 2 of 41 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `33` (src/internal/periodic-bspline/PERIODIC_BSPLINE_KNOT_FILTER.ts:5), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79), `0x7ff00000` (src/internal/binary64/binary64Operations/powBinary64.ts:87) (59 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `interpolate` (src/internal/loft/engineViewLoft/create.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/curve/AutoMovieGeometrySplineCurve.ts:66 and name it here.

- satisfied: false

# src/geometry/curve/AutoMovieGeometrySplineCurve.ts#AutoMovieGeometrySplineCurve.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `jet` holds 3 declarations (91 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometrySplineCurve.ts:84 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `jet` holds 3 declarations (91 lines) and was not read in full. 0 of 3 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/periodic-bspline/jetPeriodicBSpline.ts:19), `4` (src/internal/periodic-bspline/jetPeriodicBSpline.ts:20). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `jet` (src/internal/surface-frame/engineLoftJet/fill.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/curve/AutoMovieGeometrySplineCurve.ts:84 and name it here.

- satisfied: false

# src/geometry/curve/AutoMovieGeometrySplineCurve.ts#AutoMovieGeometrySplineCurve.project

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `project` holds 44 declarations (606 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometrySplineCurve.ts:113 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `project` holds 44 declarations (606 lines) and was not read in full. 6 of 44 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/periodic-bspline/projectPeriodicBSpline.ts:32), `6` (src/internal/periodic-bspline/projectPeriodicBSpline.ts:58), `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36), `0x413921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:42) (121 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `project` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/periodic-bspline/projectPeriodicBSpline.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometrySplineCurve.ts:113 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometrySplineCurve.ts#AutoMovieGeometrySplineCurve.width

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`width`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `width` (src/geometry/curve/AutoMovieGeometrySplineCurve.ts:34) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`width`) was read in full. Method: one coefficient block per coordinate. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `width` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/curve/AutoMovieGeometrySplineCurve.ts:34 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
