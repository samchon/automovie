# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.stand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration rising from seated haunches to a square stand between authored instants; the compiler solves the rise.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes literal sit and stand key records with optional authored seated turns, computing no joint motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionQuadruped.stand: Returns a legged-pose declaration rising from seated haunches to a square stand between authored instants; the compiler solves the rise. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("quadruped act %s compiles its posture keys", row `stand`) exercises `AutoMovieMotionQuadruped.stand` directly and asserts that quadruped act stand compiles its posture keys.
