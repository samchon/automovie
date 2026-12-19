# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.plane

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a planing hull condition over a film span; the compiler solves its planing motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored planing course props into a literal planing course, without computing wetted length or trim.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionSail.plane: Returns an entity movement declaring a planing hull condition over a film span; the compiler solves its planing motion. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.test.ts` ("a planing hull advances at its authored speed and rises onto the plane") exercises `AutoMovieMotionSail.plane` directly and asserts that a planing hull advances at its authored speed and rises onto the plane.
