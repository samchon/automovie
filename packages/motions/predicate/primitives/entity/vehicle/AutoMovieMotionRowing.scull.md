# src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.scull

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a sculling shell's stroke settings along its trajectory; the compiler drives the hull and synchronized oars.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The guide carries the authored stroke, model reference and course. The compiler binds the hull and resolves blade and seat motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionRowing.scull: Returns a vehicle movement declaring a sculling shell's stroke settings along its trajectory; the compiler drives the hull and synchronized oars. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.test.ts` ("a sculling shell carries its synchronized oars over the authored course") exercises `AutoMovieMotionRowing.scull` directly and asserts that a sculling shell carries its synchronized oars over the authored course.
