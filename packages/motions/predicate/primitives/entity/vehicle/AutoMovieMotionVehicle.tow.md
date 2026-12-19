# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.tow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a leader guide coupling the towed rig to a coupling site; the compiler trails the vehicle behind the leader.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored leader guide fields beside the entity and towed sheet references, computing no coupling transform.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionVehicle.tow: Returns a vehicle movement declaring a leader guide coupling the towed rig to a coupling site; the compiler trails the vehicle behind the leader. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.test.ts` ("tow trails a cart behind its leader") exercises `AutoMovieMotionVehicle.tow` directly and asserts that tow trails a cart behind its leader.
