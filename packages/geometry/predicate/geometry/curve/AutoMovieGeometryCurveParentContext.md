# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.bind

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`bind`, `bindCurveParentBoundary`) was read in full. The call path reaches `bindCurveParentBoundary` (src/internal/curve/bindCurveParentBoundary.ts:13), which refuses with a message about an anatomical connection. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bind`, `bindCurveParentBoundary`) was read in full. Method: a proper rotation and its transpose as inverse; an unknown or mismatched name throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `bind` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/bindCurveParentBoundary.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:124 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.direction

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`direction`, `readCurveParentDirection`, `dot`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `direction` (src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:53) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`direction`, `readCurveParentDirection`, `dot`) was read in full. Method: a proper rotation and its transpose as inverse; an unknown or mismatched name throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `direction` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/readCurveParentDirection.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:53 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`frame`, `readCurveParentFrame`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `frame` (src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:97) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`frame`, `readCurveParentFrame`) was read in full. Method: a proper rotation and its transpose as inverse; an unknown or mismatched name throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `frame` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:97 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.inverseDirection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`inverseDirection`, `readInverseCurveParentDirection`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `inverseDirection` (src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:75) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`inverseDirection`, `readInverseCurveParentDirection`) was read in full. Method: a proper rotation and its transpose as inverse; an unknown or mismatched name throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `inverseDirection` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/readInverseCurveParentDirection.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:75 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.inversePoint

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`inversePoint`, `transformInverseCurveParentPoint`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `inversePoint` (src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:86) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`inversePoint`, `transformInverseCurveParentPoint`) was read in full. Method: a proper rotation and its transpose as inverse; an unknown or mismatched name throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `inversePoint` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/transformInverseCurveParentPoint.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:86 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `point` holds 4 declarations (73 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:64 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `point` holds 4 declarations (73 lines) and was not read in full. 0 of 4 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/matrix/matrix4/transformPoint.ts:9), `8` (src/internal/matrix/matrix4/transformPoint.ts:9), `12` (src/internal/matrix/matrix4/transformPoint.ts:9), `5` (src/internal/matrix/matrix4/transformPoint.ts:10) (9 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `point` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/transformCurveParentPoint.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:64 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.publish

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `publish` holds 8 declarations (224 lines) and was not read in full. The call path reaches `publishCurveParentBoundary` (src/internal/curve/publishCurveParentBoundary.ts:11), which refuses with a message about an anatomical connection. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `publish` holds 8 declarations (224 lines) and was not read in full. 0 of 8 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `64` (src/internal/curve/engineCurve/assertCurve64.ts:27), `32` (src/internal/curve/engineCurve/assertCurve64.ts:88). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `publish` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/publishCurveParentBoundary.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:105 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
