# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.attend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration turning the head on a cue with authored spherical turns and an optional subsequent sit; the compiler fits the attention.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs literal stand, cue, focused and optional seated key records from the authored times and turns, without computing pose or timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionQuadruped.attend` keeps its promise: Returns a legged-pose declaration turning the head on a cue with authored spherical turns and an optional subsequent sit; the compiler fits the attention. The quadruped posture acts share the legged path checked by `src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts`, which verifies tempo refusal and changes in plan and pose; no dedicated SDK case yet drives this posture act.
