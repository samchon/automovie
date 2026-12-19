# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.sit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration lowering a standing animal to its haunches between authored start and end instants; the compiler solves the sit.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds literal stand and sit key records carrying the optional authored seated turns, with no posture fitting or support solve.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionQuadruped.sit` keeps its promise: Returns a legged-pose declaration lowering a standing animal to its haunches between authored start and end instants; the compiler solves the sit. The quadruped posture acts share the legged path checked by `src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts`, which verifies tempo refusal and changes in plan and pose; no dedicated SDK case yet drives this posture act.
