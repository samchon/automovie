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

Only the supplied string determines whether `nonEmpty` appends a finding. The caller's path and label identify the field without selecting a different validation rule.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

[`nonEmpty`](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/validation/AutoMovieGeometryViolationCollector.ts#L86-L96) trims the string for the length check. Zero remaining characters cause one `type` error at the supplied path with the original value.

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

[`push`](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/validation/AutoMovieGeometryViolationCollector.ts#L34-L46) appends one finding in traversal order. Severity defaults to error. The finding includes an overshoot only when supplied, in the caller's units.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public class in `src/validation/AutoMovieGeometryViolationCollector.test.ts`, verifying insertion order, severity, and optional overshoot fields.

- satisfied: true

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.range

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`range`, `describeInvalidValue`, `violation`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `range` (src/validation/AutoMovieGeometryViolationCollector.ts:67) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [closed comparison](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/validation/AutoMovieGeometryViolationCollector.ts#L63-L83) accepts infinity at a matching infinite endpoint. The [collector interface](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/interface/src/validation/IAutoMovieViolationCollector.ts#L32-L46) requires a finite value. Reconcile the rule for unbounded intervals at the public boundary.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [range case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/validation/AutoMovieGeometryViolationCollector.test.ts#L40-L65) checks finite endpoints, excursions, NaN and both infinities against `[0, 1]`. The unbounded example checks only 5 in `[1, Infinity]`. Check both signs of infinity against matching infinite endpoints.

- satisfied: false

# src/validation/AutoMovieGeometryViolationCollector.ts#AutoMovieGeometryViolationCollector.prototype.toValidation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The collector's ordered findings supply the data. Only severity decides which list receives each finding. Neither the input path nor the checked subject changes that choice.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

[`toValidation`](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/validation/AutoMovieGeometryViolationCollector.ts#L166-L171) partitions findings in collection order. The [validation result](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/interface/src/validation/IAutoMovieConstraintValidation.ts#L1-L5) carries findings alone, so its value is null in either branch. It sets `success` to true exactly when the error list is empty and omits an empty warning list.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public partition case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/validation/AutoMovieGeometryViolationCollector.test.ts#L8-L38) checks `success: false` with errors at `a.x` and `c.z` in order and a warning at `b.y`. A separate collector with one warning reports `success: true` and keeps that warning.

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

[`warn`](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/validation/AutoMovieGeometryViolationCollector.ts#L48-L61) passes the supplied finding and optional overshoot to `push` with warning severity. The warning alone leaves validation successful.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public class in `src/validation/AutoMovieGeometryViolationCollector.test.ts`, verifying warning-severity storage and non-failing `toValidation()` output.

- satisfied: true
