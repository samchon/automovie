# src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts#AutoMovieGeometryConvexSupportLoft.isValidControls

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`isValidControls`, `isValidControls`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `isValidControls` (src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts:18) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`isValidControls`, `isValidControls`) was read in full. Method: comparisons of each control with its stated domain. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `isValidControls` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineConvexSupportLoft/isValidControls.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts:18 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts#AutoMovieGeometryConvexSupportLoft.realize

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `realize` holds 194 declarations (3622 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts:37 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `realize` holds 194 declarations (3622 lines) and was not read in full. 21 of 194 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46), `20` (src/internal/binary64/binary64Operations/atan2Binary64.ts:50), `60` (src/internal/binary64/binary64Operations/atan2Binary64.ts:52), `0.5` (src/internal/binary64/binary64Operations/atan2Binary64.ts:52) (233 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `realize` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineConvexSupportLoft/realize.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryConvexSupportLoft.ts:37 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
