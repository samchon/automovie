# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.direction

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `direction` holds 11 declarations (108 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/validation/AutoMovieGeometryViolationCollector.ts:106 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `direction` holds 11 declarations (108 lines) and was not read in full. 1 of 11 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `2.2250738585072014e-308` (src/internal/binary64/MINIMUM_NORMAL_BINARY64.ts:6), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (8 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `direction` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/direction-admission/directionLength.test.ts). Repair: add a test of src/validation/AutoMovieGeometryViolationCollector.ts:106 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.nonEmpty

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`nonEmpty`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `nonEmpty` (src/validation/AutoMovieGeometryViolationCollector.ts:93) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`nonEmpty`) was read in full. Method: appending one finding, or partitioning findings by severity. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `nonEmpty` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/validation/AutoMovieGeometryViolationCollector.ts:93 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.positive

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`positive`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `positive` (src/validation/AutoMovieGeometryViolationCollector.ts:128) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Broken. The call closure (`positive`) was read in full. The public comment says any value that is not a finite number above zero fails, but src/validation/AutoMovieGeometryViolationCollector.ts:133 tests only `undefined` and `value <= 0`, so NaN and +Infinity pass. Repair: refuse with `!(value > 0) || value === Infinity`, or correct the stated contract.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `positive` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/validation/AutoMovieGeometryViolationCollector.ts:128 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.push

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`push`, `violation`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `push` (src/validation/AutoMovieGeometryViolationCollector.ts:35) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`push`, `violation`) was read in full. Method: appending one finding, or partitioning findings by severity. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `push` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/validation/AutoMovieGeometryViolationCollector.ts:35 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.range

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `range` holds 3 declarations (61 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/validation/AutoMovieGeometryViolationCollector.ts:67 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `range` holds 3 declarations (61 lines) and was not read in full. 0 of 3 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `range` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/validation/AutoMovieGeometryViolationCollector.ts:67 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.toValidation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`toValidation`, `toValidation`, `foldConstraintFindings`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `toValidation` (src/validation/AutoMovieGeometryViolationCollector.ts:168) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`toValidation`, `toValidation`, `foldConstraintFindings`) was read in full. Method: appending one finding, or partitioning findings by severity. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `toValidation` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/validation-shared/toValidation.test.ts). Repair: add a test of src/validation/AutoMovieGeometryViolationCollector.ts:168 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.unitQuaternion

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `unitQuaternion` holds 9 declarations (88 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/validation/AutoMovieGeometryViolationCollector.ts:150 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `unitQuaternion` holds 9 declarations (88 lines) and was not read in full. 1 of 9 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-6` (src/internal/rig-reading/UNIT_TOLERANCE.ts:7), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (8 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `unitQuaternion` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/binary64/binary64Operations/elementaryFunctions.test.ts, src/internal/model-runtime/formedForms.test.ts). Repair: add a test of src/validation/AutoMovieGeometryViolationCollector.ts:150 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.warn

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`warn`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `warn` (src/validation/AutoMovieGeometryViolationCollector.ts:53) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`warn`) was read in full. Method: appending one finding, or partitioning findings by severity. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `warn` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/validation/AutoMovieGeometryViolationCollector.ts:53 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
