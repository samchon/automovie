# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.tow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a leader guide coupling the towed rig to a coupling site; the compiler trails the vehicle behind the leader.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored leader guide fields beside the entity and towed sheet references, computing no coupling transform.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionVehicle.tow` keeps its promise: Returns a vehicle movement declaring a leader guide coupling the towed rig to a coupling site; the compiler trails the vehicle behind the leader. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
