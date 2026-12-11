# src/motion/IAutoMovieMotionHumanWalkGait.ts#IAutoMovieMotionHumanWalkGait

## @evidence contracts/development/common.md#meaningful-documentation

A custom gait defines dimensionless speed, body-relative step and swing, carriage and optional foot elevation in degrees.

## @evidence contracts/development/design.md#principled-representation

The swing share distinguishes a gait with continuous support from one with flight. A positive heel elevation selects the forefoot rocker, with a walking gait retaining that support at arrival.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The existing heel elevation and swing share select raised walking, flat walking or a flight gait without a separate stance option. The shared gait command owns the resulting footfalls and supports.
