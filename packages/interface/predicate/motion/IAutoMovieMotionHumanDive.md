# src/motion/IAutoMovieMotionHumanDive.ts#IAutoMovieMotionHumanDive.IGroundArrival

## @evidence contracts/development/common.md#meaningful-documentation

The request gives the supporting foot, push time, takeoff velocity, ground friction and time after touchdown.

## @evidence contracts/development/design.md#principled-representation

The launch describes motion at the last plant. Ground friction applies after the actual material arrival and the stated span must include the stop.

## @evidence contracts/development/design.md#minimal-and-owned-surface

An author sets the push, target motion and surface material. Flight and contact commands own the landing clock and rate of motion at touchdown.

# src/motion/IAutoMovieMotionHumanDive.ts#IAutoMovieMotionHumanDive.IGoalkeeperDive

## @evidence contracts/development/common.md#meaningful-documentation

The keeper names which side the search for the save carries them toward.

## @evidence contracts/development/design.md#principled-representation

The selected side fixes the direction of the layout and admits an arrival only on that side of the body.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The two sides share the same ground arrival input and its measuring commands.

# src/motion/IAutoMovieMotionHumanDive.ts#IAutoMovieMotionHumanDive.ISlidingTackle

## @evidence contracts/development/common.md#meaningful-documentation

The tackle gives the hip that bears and the amount of turn that lowers that hip.

## @evidence contracts/development/design.md#principled-representation

The tackle carries forward motion. The hip and lean select the touchdown attitude and the displayed exterior must agree with that bearing.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tackle supplies only the hip-specific settings over the shared push and arrival inputs.
