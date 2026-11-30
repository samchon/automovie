# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.IProps

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the entity, sheet, course, surface, coasts and cadence, each with its unit, default and source.

## @evidence contracts/development/design.md#principled-representation

The course is a plan the engine already admitted, so the law never re-plans it; the law admits the sheet against the entity's rig and the course's bends, steps and reversed stretches.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Surface, coasts and cadence are optional because a car on a flat road, a motorcycle and a single-speed bicycle need none of them; each has a reader in the law.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.IProps.cadence

## @evidence contracts/development/common.md#meaningful-documentation

The preferred cadence a rider shifts to, 80 rpm when absent, with its source.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.IProps.coasts

## @evidence contracts/development/common.md#meaningful-documentation

Freewheeling stretches in course metres, none when absent.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.IProps.course

## @evidence contracts/development/common.md#meaningful-documentation

The planned course the root follows.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.IProps.entity

## @evidence contracts/development/common.md#meaningful-documentation

The vehicle's entity, whose rig names every sheet link.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.IProps.surface

## @evidence contracts/development/common.md#meaningful-documentation

The road or water under the vehicle at a second, the course's height when absent.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.IProps.vehicle

## @evidence contracts/development/common.md#meaningful-documentation

The kinematic sheet.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.ICoast

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a freewheeling stretch and its bounds.

## @evidence contracts/development/design.md#principled-representation

Course metres, so a coast stays on the same stretch whatever the speed; the law refuses coasts out of order or off the course.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A bicycle wheeled by hand or coasting downhill is what it states.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.ICoast.from

## @evidence contracts/development/common.md#meaningful-documentation

Where it begins, course metres.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.ICoast.to

## @evidence contracts/development/common.md#meaningful-documentation

Where it ends, after `from`.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a planned ride.

## @evidence contracts/development/design.md#principled-representation

The `success` literal discriminates the result, as convention requires.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The entity plan is all a reader needs.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.ISuccess.plan

## @evidence contracts/development/common.md#meaningful-documentation

The vehicle's plan.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.ISuccess.success

## @evidence contracts/development/common.md#meaningful-documentation

The true literal marks a planned ride.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc lists the defects a ride is refused for.

## @evidence contracts/development/design.md#principled-representation

It is the course's failure shape, so an author fixes a ride and its course the same way.

## @evidence contracts/development/design.md#minimal-and-owned-surface

No second refusal shape is added until a generic motions refusal exists.

# src/motion/IAutoMovieMotionVehicleDrive.ts#IAutoMovieMotionVehicleDrive.IResult

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the ride or its refusal.

## @evidence contracts/development/design.md#principled-representation

A success union discriminated by `success`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The law's one return shape.
