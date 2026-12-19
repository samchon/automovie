# src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement with an authored waypoint states course and rotor travel; the compiler plans craft attitude, tilt and rotor blades.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps the author's waypoint list into the states array unchanged and forwards rotor bindings and tilt limit, with no flight dynamics computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionRotorcraft.flight: Returns an entity movement with an authored waypoint states course and rotor travel; the compiler plans craft attitude, tilt and rotor blades. The public SDK test `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.test.ts` ("flight carries a quadrotor through its waypoints and turns every rotor") exercises `AutoMovieMotionRotorcraft.flight` directly and asserts that flight carries a quadrotor through its waypoints and turns every rotor.
