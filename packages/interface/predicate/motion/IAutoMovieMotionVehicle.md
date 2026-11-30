# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle

## @evidence contracts/development/common.md#meaningful-documentation

States what vehicle kinematics covers, which engine owner reads it, the vehicle frame and the units and signs of curvatures and angles.

## @evidence contracts/development/design.md#principled-representation

Each operation reads the geometric quantities its closed form needs, all in one vehicle frame with one sign convention.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It names no car, bicycle or trailer model; any steered, leaning or towed body shares it.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IAckermann

## @evidence contracts/development/common.md#meaningful-documentation

Describes a four-wheeled vehicle's steering geometry on a curve.

## @evidence contracts/development/design.md#principled-representation

Wheelbase, track, the course point's offset, the curvature and the direction of travel fix the Ackermann angles.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Reverse is optional with a forward default.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IAckermann.wheelbase

## @evidence contracts/development/common.md#meaningful-documentation

Names the distance between the axles, its unit and that it is positive.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IAckermann.track

## @evidence contracts/development/common.md#meaningful-documentation

Names the distance between the steered kingpins, its unit and that it is nonnegative.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IAckermann.rear

## @evidence contracts/development/common.md#meaningful-documentation

Names the course point's distance to the rear axle, its unit, its bound and a typical value.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IAckermann.curvature

## @evidence contracts/development/common.md#meaningful-documentation

Names the course point's curvature, its unit and sign.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IAckermann.reverse

## @evidence contracts/development/common.md#meaningful-documentation

Names backward travel, what it does to the wheels and the default.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ISteer

## @evidence contracts/development/common.md#meaningful-documentation

Describes road-wheel steer angles.

## @evidence contracts/development/design.md#principled-representation

Both front wheels, the bicycle model's single wheel and the rear axle's radius are what a law reads for wheels, a steering column and a body's turn.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries those four values only.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ISteer.left

## @evidence contracts/development/common.md#meaningful-documentation

Names the left wheel's angle, its unit and sign.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ISteer.right

## @evidence contracts/development/common.md#meaningful-documentation

Names the right wheel's angle, its unit and sign.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ISteer.mean

## @evidence contracts/development/common.md#meaningful-documentation

Names the bicycle model's angle, its unit and sign, and that a steering column's ratio multiplies it.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ISteer.radius

## @evidence contracts/development/common.md#meaningful-documentation

Names the rear axle's turning radius, its unit and its value on a straight.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IWheel

## @evidence contracts/development/common.md#meaningful-documentation

Describes a wheel's path rate inputs.

## @evidence contracts/development/design.md#principled-representation

The course point's offset and curvature and the wheel's contact fix the wheel's distance to the turn centre.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It shares the offset and curvature meaning with `IAckermann`.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IWheel.rear

## @evidence contracts/development/common.md#meaningful-documentation

Names the course point's distance to the rear axle, its unit and bound.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IWheel.curvature

## @evidence contracts/development/common.md#meaningful-documentation

Names the course point's curvature, its unit and sign.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IWheel.position

## @evidence contracts/development/common.md#meaningful-documentation

Names the wheel's contact, its frame, unit and origin, and that its height is ignored.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ITyre

## @evidence contracts/development/common.md#meaningful-documentation

Describes a two-wheeler's tyre profile for the lean correction.

## @evidence contracts/development/design.md#principled-representation

The crown radius and the centre of mass's height fix the contact's roll-out and so the extra lean.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries the two values the correction reads.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ITyre.crown

## @evidence contracts/development/common.md#meaningful-documentation

Names the crown radius, its unit and bound.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ITyre.height

## @evidence contracts/development/common.md#meaningful-documentation

Names the centre of mass's upright height, its unit and that it exceeds the crown.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ILean

## @evidence contracts/development/common.md#meaningful-documentation

Describes a two-wheeler in a steady turn.

## @evidence contracts/development/design.md#principled-representation

Speed, curvature and an optional tyre fix the balance lean.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tyre is optional with a knife-edge default.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ILean.speed

## @evidence contracts/development/common.md#meaningful-documentation

Names the speed and its unit.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ILean.curvature

## @evidence contracts/development/common.md#meaningful-documentation

Names the path curvature, its unit and sign.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ILean.tyre

## @evidence contracts/development/common.md#meaningful-documentation

Names the tyre profile and the knife-edge default.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IFork

## @evidence contracts/development/common.md#meaningful-documentation

Describes a two-wheeler's front fork on a curve.

## @evidence contracts/development/design.md#principled-representation

Wheelbase, caster, curvature and lean fix the handlebar angle by projection.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The lean is optional with an upright default.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IFork.wheelbase

## @evidence contracts/development/common.md#meaningful-documentation

Names the distance between the tyre contacts, its unit and that it is positive.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IFork.caster

## @evidence contracts/development/common.md#meaningful-documentation

Names the caster angle, its reference, unit and range.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IFork.curvature

## @evidence contracts/development/common.md#meaningful-documentation

Names the path curvature, its unit and sign.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IFork.lean

## @evidence contracts/development/common.md#meaningful-documentation

Names the lean, its unit and sign, and the upright default.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ITow

## @evidence contracts/development/common.md#meaningful-documentation

Describes a towed axle behind a hitch on a straight or an arc.

## @evidence contracts/development/design.md#principled-representation

Drawbar, starting hitch angle, curvature and signed distance fix the tractrix's closed form for one leg.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One leg per call; a law chains legs by passing each end angle on, so no path type is imposed.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ITow.drawbar

## @evidence contracts/development/common.md#meaningful-documentation

Names the hitch-to-axle distance, its unit and that it is positive.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ITow.angle

## @evidence contracts/development/common.md#meaningful-documentation

Names the starting hitch angle, its definition, unit and sign.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ITow.curvature

## @evidence contracts/development/common.md#meaningful-documentation

Names the hitch path's curvature, its unit and sign.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ITow.distance

## @evidence contracts/development/common.md#meaningful-documentation

Names the hitch's signed path length, its unit and that a negative value backs up.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

Describes steer angles as a result.

## @evidence contracts/development/design.md#principled-representation

A success discriminant with its value.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only the discriminant and the angles.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ISuccess.success

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.ISuccess.value

## @evidence contracts/development/common.md#meaningful-documentation

Names the angles.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

Describes a curve the geometry cannot follow.

## @evidence contracts/development/design.md#principled-representation

A failure discriminant with the broken condition.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only the discriminant and the reason.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IFailure.success

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionVehicle.ts#IAutoMovieMotionVehicle.IFailure.reason

## @evidence contracts/development/common.md#meaningful-documentation

Names which condition the curve breaks.
