# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.lie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration lying on the chest, optionally rolling to a side or back and rising; the compiler fits the postures and supports.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Assembles literal stand, lie and optional roll keys from the authored instants and roll posture with stop flags, without solving the rest or roll.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionQuadruped.lie` keeps its promise: Returns a legged-pose declaration lying on the chest, optionally rolling to a side or back and rising; the compiler fits the postures and supports. The quadruped posture acts share the legged path checked by `src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts`, which verifies tempo refusal and changes in plan and pose; no dedicated SDK case yet drives this posture act.
