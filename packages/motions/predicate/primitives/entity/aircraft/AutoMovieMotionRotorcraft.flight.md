# src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement with an authored waypoint states course and rotor travel; the compiler plans craft attitude, tilt and rotor blades.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps the author's waypoint list into the states array unchanged and forwards rotor bindings and tilt limit, with no flight dynamics computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionRotorcraft.flight` keeps its promise: Returns an entity movement with an authored waypoint states course and rotor travel; the compiler plans craft attitude, tilt and rotor blades. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
