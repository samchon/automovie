# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.shake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration holding a square stand while selected links roll about their twist axes; the compiler animates the shake.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds literal stand keys at the authored window start and end plus a one-element shake list holding that window, without evaluating roll angles.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionQuadruped.shake` keeps its promise: Returns a legged-pose declaration holding a square stand while selected links roll about their twist axes; the compiler animates the shake. The quadruped posture acts share the legged path checked by `src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts`, which verifies tempo refusal and changes in plan and pose; no dedicated SDK case yet drives this posture act.
