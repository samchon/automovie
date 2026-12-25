# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.direction

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`direction`, `directionLength`, `MINIMUM_NORMAL_BINARY64`, `length`, `hypotBinary64`, `powerOfTwo`, `push`, `violation`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `direction` (src/validation/AutoMovieGeometryViolationCollector.ts:106) is decided solely by its arguments, the collector state and IEEE 754 binary64 constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`direction`, `directionLength`, `MINIMUM_NORMAL_BINARY64`, `length`, `hypotBinary64`, `powerOfTwo`, `push`, `violation`) was read in full. Method: scaled binary64 Euclidean norm (`hypotBinary64`, citing LAPACK and fdlibm with exact powers of two `2^-450`, `2^500`, `2^±600`) checked against the IEEE 754 binary64 minimum normal `2^-1022` (`MINIMUM_NORMAL_BINARY64`) and finiteness.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public class in `src/validation/AutoMovieGeometryViolationCollector.test.ts` across orthogonal and diagonal axes at varied scales (`1`, `3.5`, `1e100`) and rejecting zero, subnormal (`2^-1050`), `NaN`, and infinite vectors.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.nonEmpty

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`nonEmpty`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `nonEmpty` (src/validation/AutoMovieGeometryViolationCollector.ts:93) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`nonEmpty`) was read in full. Method: appending one finding, or partitioning findings by severity. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public class in `src/validation/AutoMovieGeometryViolationCollector.test.ts`, verifying acceptance of non-blank strings and `type` violation emission on empty and whitespace-only strings.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.positive

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`positive`, `push`, `violation`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `positive` (src/validation/AutoMovieGeometryViolationCollector.ts:128) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`positive`, `push`, `violation`) was read in full. Method: strict finite positivity check (`value === undefined || !Number.isFinite(value) || value <= 0`), rejecting `undefined`, `0`, `-0`, negative values, `NaN`, `+Infinity`, and `-Infinity` as stated in the public contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public class in `src/validation/AutoMovieGeometryViolationCollector.test.ts` across subnormal, unit, and `Number.MAX_VALUE` positive values and refusing `undefined`, `0`, `-0`, `-1`, `NaN`, `+Infinity`, and `-Infinity`.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.push

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`push`, `violation`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `push` (src/validation/AutoMovieGeometryViolationCollector.ts:35) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`push`, `violation`) was read in full. Method: appending one finding, or partitioning findings by severity. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public class in `src/validation/AutoMovieGeometryViolationCollector.test.ts`, verifying insertion order, severity, and optional overshoot fields.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.range

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`range`, `describeInvalidValue`, `violation`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `range` (src/validation/AutoMovieGeometryViolationCollector.ts:67) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`range`, `describeInvalidValue`, `violation`) was read in full. Method: closed-interval membership check (`value >= min && value <= max`), rejecting out-of-range values and `NaN` with safe string rendering via `describeInvalidValue`. It holds no extra constants, tolerances, or iteration limits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public class in `src/validation/AutoMovieGeometryViolationCollector.test.ts` across closed finite and half-infinite intervals, rejecting below-min, above-max, `NaN`, `+Infinity`, and `-Infinity`.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.toValidation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`toValidation`, `toValidation`, `foldConstraintFindings`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `toValidation` (src/validation/AutoMovieGeometryViolationCollector.ts:169) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`toValidation`, `toValidation`, `foldConstraintFindings`) was read in full. Method: appending one finding, or partitioning findings by severity. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public class in `src/validation/AutoMovieGeometryViolationCollector.test.ts`, verifying partitioning of errors vs warnings and `valid: true` when only warnings are recorded.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.unitQuaternion

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`unitQuaternion`, `hypotBinary64`, `powerOfTwo`, `UNIT_TOLERANCE`, `push`, `violation`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `unitQuaternion` (src/validation/AutoMovieGeometryViolationCollector.ts:151) is decided solely by its quaternion argument, `UNIT_TOLERANCE`, and IEEE 754 binary64 arithmetic.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`unitQuaternion`, `hypotBinary64`, `powerOfTwo`, `UNIT_TOLERANCE`, `push`, `violation`) was read in full. Method: 4-component scaled Euclidean norm (`hypotBinary64`, citing LAPACK and fdlibm) compared against `1` within `UNIT_TOLERANCE = 1e-6` (origin documented in `UNIT_TOLERANCE.ts`: rigid-transform contract, `<= 0.002 mm` at `2 m` lever), rejecting non-finite norms/components (`!Number.isFinite(norm)`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public class in `src/validation/AutoMovieGeometryViolationCollector.test.ts` across identity and unit rotations about X, Y, and Z axes and refusing zero, non-unit, `NaN`, and infinite quaternions.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.warn

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`warn`, `push`, `violation`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `warn` (src/validation/AutoMovieGeometryViolationCollector.ts:53) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`warn`, `push`, `violation`) was read in full. Method: appending one finding, or partitioning findings by severity. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public class in `src/validation/AutoMovieGeometryViolationCollector.test.ts`, verifying warning-severity storage and non-failing `toValidation()` output.

- satisfied: true
