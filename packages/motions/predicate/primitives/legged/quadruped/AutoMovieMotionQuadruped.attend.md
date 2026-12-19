# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.attend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration turning the head on a cue with authored spherical turns and an optional subsequent sit; the compiler fits the attention.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs literal stand, cue, focused and optional seated key records from the authored times and turns, without computing pose or timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionQuadruped.attend: Returns a legged-pose declaration turning the head on a cue with authored spherical turns and an optional subsequent sit; the compiler fits the attention. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("quadruped act %s compiles its posture keys", row `attend`) exercises `AutoMovieMotionQuadruped.attend` directly and asserts that quadruped act attend compiles its posture keys.
