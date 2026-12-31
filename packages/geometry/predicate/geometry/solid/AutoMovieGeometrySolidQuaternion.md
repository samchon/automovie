# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.fromAxisAngle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidQuaternion.fromAxisAngle](../../../src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts), through [readAxisAngleScalars.ts](../../../src/internal/rotation/readAxisAngleScalars.ts), turns an axis and a right-handed angle in degrees into a unit quaternion. The record form of the same operation shares this kernel. Human derives jaw turns and skin chains with it. A zero axis gives no turn, as documented, and any other length of the axis gives the same turn.

`src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts#a turn about an axis is that of Rodrigues' formula, whatever the length of the axis` compares four axes and six angles with another formula. None of the cited tests has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One square root and one sine and cosine pair give all four numbers. A zero axis returns before the sine. No shape or mass is computed.
- Shape construction: Not applicable. A rotation makes no surface.
- Spatial queries: Not applicable. The axis is given.
- Coupling: Sine and cosine come from one reduction of the half angle, so both belong to the same quadrant.
- Numerical decisions: The comparison of the length with zero is exact in effect. Coordinates below 2^-511 or above 2^510 are divided by the largest one first, so only the zero axis has a length of zero.
- Approximation: None is fitted here. The error is a fixed number of roundings of numbers up to one, plus the rounding of degrees to radians, which grows with the angle.

`src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts#handles zero axis, extreme axis scales, large vectors, inverse products and non-mutation` checks axes from 1e-200 to 1e200. An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The sine and cosine pass through a module buffer and are handed over as numbers before anything else runs, so it carries nothing between calls. Each call returns a new tuple. A caller that turns one axis by many angles has `prepareAxisAngle` of the record form.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.multiply

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidQuaternion.multiply](../../../src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts), through [readQuaternionProduct.ts](../../../src/internal/rotation/readQuaternionProduct.ts), composes two rotations, of which the right one acts first. The record form shares the kernel. Human composes jaw slides and tongue frames with it. It has no threshold.

`src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts#the right operand of a product acts first` checks the order with two turns about different axes. None of the cited tests has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Sixteen products and twelve sums give the four numbers. Two rotation matrices would take twenty-seven products and then lose the quaternion. No shape or mass is computed.
- Shape construction: Not applicable.
- Spatial queries: Not applicable.
- Coupling: The product is direct. No sign is chosen, because opposite quaternions describe the same rotation.
- Numerical decisions: None.
- Approximation: None is fitted. For unit operands each number is off by at most a few units of 2^-53. The product is not normalized, so a long chain drifts slowly from unit length and its caller normalizes it.

`src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts#tuple operations match record rotations bitwise with one read per component` compares both forms bit by bit. An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The product costs less than a lookup by eight numbers. It reads each number once, writes no operand and keeps nothing.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.rotate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolidQuaternion.rotate](../../../src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts), through [readRotatedVectorScalars.ts](../../../src/internal/rotation/readRotatedVectorScalars.ts), turns a vector by a unit quaternion. The record form shares the kernel. Human turns levers of the jaw, tongue offsets and skin chains with it. The quaternion must have unit length, as documented.

`src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts#a turn about an axis is that of Rodrigues' formula, whatever the length of the axis` compares turned vectors with another formula. None of the cited tests has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Two cross products and one scaling turn the vector. Two quaternion products would multiply thirty-two times. No shape or mass is computed.
- Shape construction: Not applicable. One vector is turned.
- Spatial queries: Not applicable.
- Coupling: The turned vector is a closed form of both inputs. Opposite quaternions give the same result, because every term holds two of their numbers.
- Numerical decisions: Each coordinate is compared with infinity. Only when one is not finite does [recoverVectorRotation](../../../src/internal/rotation/recoverVectorRotation.ts) repeat the formula on a sixteenth of the vector and add the small part that this division loses. Finite coordinates keep their first value.
- Approximation: None is fitted. For a unit quaternion the error is a fixed number of roundings of numbers up to thirteen times the largest coordinate.

`src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts#handles zero axis, extreme axis scales, large vectors, inverse products and non-mutation` turns a vector of 1e307 and keeps its coordinate of 1e-320. An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The formula needs no prepared matrix for a single vector. It writes neither input and keeps nothing, so an edited vector or rotation only needs a new call.

- satisfied: true
