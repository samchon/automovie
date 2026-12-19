# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a trajectory guide for the answered sheet; the compiler drives, wheels, rides or rows the vehicle.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored guide fields into a literal trajectory guide alongside the entity and vehicle references, computing no kinematics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionVehicle.drive: Returns a vehicle movement declaring a trajectory guide for the answered sheet; the compiler drives, wheels, rides or rows the vehicle. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.test.ts` ("a driving link the rig lacks is refused and the refusal names it") exercises `AutoMovieMotionVehicle.drive` directly and asserts that a driving link the rig lacks is refused and the refusal names it.
