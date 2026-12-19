# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a trajectory guide for the answered sheet; the compiler drives, wheels, rides or rows the vehicle.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored guide fields into a literal trajectory guide alongside the entity and vehicle references, computing no kinematics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionVehicle.drive` keeps its promise: Returns a vehicle movement declaring a trajectory guide for the answered sheet; the compiler drives, wheels, rides or rows the vehicle. The SDK test coverage in `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.test.ts` (AutoMovieMotionVehicle.test) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
