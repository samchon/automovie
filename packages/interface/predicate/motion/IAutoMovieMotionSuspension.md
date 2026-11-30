# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension

## @evidence contracts/development/common.md#meaningful-documentation

States what a sprung body's response is, the behaviours it covers, which engine owner reads it and how each mode is solved.

## @evidence contracts/development/design.md#principled-representation

The chassis acceleration as a function of time, three modes and an interval fix the body's offset at every second.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It names no car; any sprung body on a moving chassis shares it.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IRotation

## @evidence contracts/development/common.md#meaningful-documentation

Describes a rotational mode on the springs, pitch or roll.

## @evidence contracts/development/design.md#principled-representation

A natural frequency, a damping ratio and a gradient fix a second-order mode and its steady angle.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It shares the frequency and damping shape with heave and adds only the gradient.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IRotation.frequency

## @evidence contracts/development/common.md#meaningful-documentation

Names the undamped natural frequency, its unit and that it is positive.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IRotation.damping

## @evidence contracts/development/common.md#meaningful-documentation

Names the damping ratio and that it is nonnegative.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IRotation.gradient

## @evidence contracts/development/common.md#meaningful-documentation

Names the steady angle per g, its unit, its vehicle-dynamics name and how it follows from mass, height and spring rate.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IHeave

## @evidence contracts/development/common.md#meaningful-documentation

Describes the vertical mode on the springs.

## @evidence contracts/development/design.md#principled-representation

A natural frequency and a damping ratio fix a second-order mode driven by vertical acceleration.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It needs no gradient, since its drive is the acceleration itself.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IHeave.frequency

## @evidence contracts/development/common.md#meaningful-documentation

Names the undamped natural frequency, its unit and that it is positive.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IHeave.damping

## @evidence contracts/development/common.md#meaningful-documentation

Names the damping ratio and that it is nonnegative.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IProps

## @evidence contracts/development/common.md#meaningful-documentation

Describes a sprung body to prepare.

## @evidence contracts/development/design.md#principled-representation

The acceleration, the three modes, the interval, the breaks and the knot spacing are everything the exact piecewise solution depends on.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The acceleration is a caller's function, so any course or ride drives it without a vehicle field here.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IProps.acceleration

## @evidence contracts/development/common.md#meaningful-documentation

Names the chassis acceleration at a second, its frame, unit and axes, that gravity is excluded, and how a car on a course forms it.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IProps.pitch

## @evidence contracts/development/common.md#meaningful-documentation

Names the pitch mode and its axis.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IProps.roll

## @evidence contracts/development/common.md#meaningful-documentation

Names the roll mode and its axis.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IProps.heave

## @evidence contracts/development/common.md#meaningful-documentation

Names the heave mode and its axis.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IProps.from

## @evidence contracts/development/common.md#meaningful-documentation

Names the first responding second and the settled state the body starts in.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IProps.to

## @evidence contracts/development/common.md#meaningful-documentation

Names the last second read and how the body settles after it.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IProps.breaks

## @evidence contracts/development/common.md#meaningful-documentation

Names the seconds where the acceleration may jump or kink, with an example, why each becomes a knot, and the default.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IProps.step

## @evidence contracts/development/common.md#meaningful-documentation

Names the longest knot spacing, its unit, that it is positive, and the engine default.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.ISample

## @evidence contracts/development/common.md#meaningful-documentation

Describes the body's offset from its chassis at one second.

## @evidence contracts/development/design.md#principled-representation

The three mode values and the composed offset transform serve both a law that reads angles and one that composes placements.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The offset is in the chassis frame, so the chassis placement stays the caller's.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.ISample.pitch

## @evidence contracts/development/common.md#meaningful-documentation

Names the pitch, its unit, axis and sign.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.ISample.roll

## @evidence contracts/development/common.md#meaningful-documentation

Names the roll, its unit, axis and sign.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.ISample.heave

## @evidence contracts/development/common.md#meaningful-documentation

Names the heave, its unit, axis and sign.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.ISample.offset

## @evidence contracts/development/common.md#meaningful-documentation

Names the offset transform, its frame, the order its rotations compose in, and how to compose it with the chassis.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IPrepared

## @evidence contracts/development/common.md#meaningful-documentation

Describes a prepared sprung body.

## @evidence contracts/development/design.md#principled-representation

A sample reader by second is the whole prepared body.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It exposes no knot table; the reader is the contract.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IPrepared.sample

## @evidence contracts/development/common.md#meaningful-documentation

Names the offset at a second and that repeated, shuffled and rate-varied reads agree.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

Describes a prepared sprung body result.

## @evidence contracts/development/design.md#principled-representation

A success discriminant with its value.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only the discriminant and the prepared body.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.ISuccess.success

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.ISuccess.value

## @evidence contracts/development/common.md#meaningful-documentation

Names the prepared body.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

Describes a body outside the oscillator's domain.

## @evidence contracts/development/design.md#principled-representation

A failure discriminant with the broken condition.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only the discriminant and the reason.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IFailure.success

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionSuspension.ts#IAutoMovieMotionSuspension.IFailure.reason

## @evidence contracts/development/common.md#meaningful-documentation

Names which condition the body breaks.
