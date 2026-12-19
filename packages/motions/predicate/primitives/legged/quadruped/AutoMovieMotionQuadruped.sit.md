# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.sit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration lowering a standing animal to its haunches between authored start and end instants; the compiler solves the sit.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds literal stand and sit key records carrying the optional authored seated turns, with no posture fitting or support solve.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionQuadruped.sit: Returns a legged-pose declaration lowering a standing animal to its haunches between authored start and end instants; the compiler solves the sit. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("quadruped act %s compiles its posture keys", row `sit`) exercises `AutoMovieMotionQuadruped.sit` directly and asserts that quadruped act sit compiles its posture keys.
