# src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement with an authored waypoint states course and rotor travel; the compiler plans craft attitude, tilt and rotor blades.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps the author's waypoint list into the states array unchanged and forwards rotor bindings and tilt limit, with no flight dynamics computed.
