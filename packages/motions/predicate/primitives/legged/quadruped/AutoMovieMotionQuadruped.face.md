# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.face

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the movement with an authored attention list turning neck and head to targets; the compiler solves the head turn over that movement.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Shallow-copies the movement object and assigns the supplied attention list, reading no skeletal pose or gaze target.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionQuadruped.face` keeps its promise: Returns the movement with an authored attention list turning neck and head to targets; the compiler solves the head turn over that movement. The quadruped posture acts share the legged path checked by `src/primitives/legged/quadruped/AutoMovieMotionLegged.test.ts`, which verifies tempo refusal and changes in plan and pose; no dedicated SDK case yet drives this posture act.
