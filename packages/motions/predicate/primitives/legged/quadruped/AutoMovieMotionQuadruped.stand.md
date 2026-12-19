# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.stand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration rising from seated haunches to a square stand between authored instants; the compiler solves the rise.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes literal sit and stand key records with optional authored seated turns, computing no joint motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionQuadruped.stand` keeps its promise: Returns a legged-pose declaration rising from seated haunches to a square stand between authored instants; the compiler solves the rise. The quadruped posture acts share the legged path checked by `src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts`, which verifies tempo refusal and changes in plan and pose; no dedicated SDK case yet drives this posture act.
