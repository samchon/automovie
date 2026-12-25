# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.fromAxisAngle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fromAxisAngle`, `axisAngle`, `quaternionNormalizationDivisor`, `identity`, `turnAboutScaledAxis`, `DEG2RAD`, `powBinary64`, `sinBinary64`, `cosBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `fromAxisAngle` (src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts:26) is decided solely by the 3D axis, angle in degrees and stated binary64 constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fromAxisAngle`, `axisAngle`, `quaternionNormalizationDivisor`, `identity`, `turnAboutScaledAxis`, `DEG2RAD`, `powBinary64`, `sinBinary64`, `cosBinary64`) was read in full. Method: Euler-Rodrigues axis-angle unit quaternion `(u sin(theta/2), cos(theta/2))` (`DEG2RAD = pi / 180`, Sun `fdlibm` `sinBinary64`/`cosBinary64`) with IEEE-754 binary64 exponent rescaling (`2^-511`, `2^510` in `quaternionNormalizationDivisor`) to avoid underflow/overflow of squared components; a zero axis returns identity `[0, 0, 0, 1]`. No iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts across unrelated axes, extreme axis scales (`1e-200`, `1`, `1e200`), angles `-170°..180°`, zero-axis no-turn identity, and non-mutation.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.multiply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`multiply`, `multiply`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `multiply` (src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts:41) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`multiply`, `multiply`) was read in full. Method: the Hamilton product. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts checking composition order (`(p q) v = p (q v)`), non-commutativity, and inverse products `q * q^-1 = [0, 0, 0, 1]` across unrelated axes and scales.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.rotate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`rotate`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `rotate` (src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts:59) is decided solely by the quaternion, 3D vector and stated binary64 rescaling constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`rotate`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Method: Rodrigues/Hamilton sandwich rotation `v + w t + q_v x t` with `t = 2 (q_v x v)` and exact power-of-two overflow recovery (`VECTOR_ROTATION_RESCALE = 16`, preserving subnormal remainders; declines non-finite inputs so IEEE-754 results stand). No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts against Rodrigues' formula across unrelated axes and angles plus extreme-magnitude/subnormal vector recovery (`[1e307, 0, 1e-320]`).

- satisfied: true
