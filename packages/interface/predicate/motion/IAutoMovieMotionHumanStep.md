# src/motion/IAutoMovieMotionHumanStep.ts#IAutoMovieMotionHumanStep.ISlip

## @evidence contracts/development/common.md#meaningful-documentation

The phase clock bounds the slip, the world frame locates its stationary plane, and the dimensionless friction coefficient applies to both soles. Omitting `entry` starts on two ground plants at rest. A sliding entry begins from the previous action's displayed tangential velocity and two bearings on the same plane. The film's resolution bounds the motion admitted over that clock.

## @evidence contracts/development/design.md#principled-representation

The rigid frame gives one position and upward direction for a plane. That and one coefficient identify the uniform Coulomb slip used by the Engine. The shared prepared phases supply its finite action clock. The entry choice distinguishes a rest onset from a continuation. The command checks the preceding placement, contacts and displayed rates before extending the slide. For a transverse continuation it also bounds the position and rate changes made when transferring the prepared trajectory to the root curve.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The command takes the existing phase and transform types. The displayed entry owns the pose, the bearing contacts and the speed. The entry choice asks the command to verify and use those values as the start of a continuation.
