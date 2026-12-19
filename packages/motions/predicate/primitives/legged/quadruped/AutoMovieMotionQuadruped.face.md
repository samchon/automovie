# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.face

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the movement with an authored attention list turning neck and head to targets; the compiler solves the head turn over that movement.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Shallow-copies the movement object and assigns the supplied attention list, reading no skeletal pose or gaze target.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionQuadruped.face: Returns the movement with an authored attention list turning neck and head to targets; the compiler solves the head turn over that movement. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("quadruped act face adds the authored attention to a movement") exercises `AutoMovieMotionQuadruped.face` directly and asserts that quadruped act face adds the authored attention to a movement.
