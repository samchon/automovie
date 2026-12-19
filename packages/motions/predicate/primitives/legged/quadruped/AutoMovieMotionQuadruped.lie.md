# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.lie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration lying on the chest, optionally rolling to a side or back and rising; the compiler fits the postures and supports.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Assembles literal stand, lie and optional roll keys from the authored instants and roll posture with stop flags, without solving the rest or roll.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionQuadruped.lie: Returns a legged-pose declaration lying on the chest, optionally rolling to a side or back and rising; the compiler fits the postures and supports. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("quadruped act %s compiles its posture keys", row `lie`) exercises `AutoMovieMotionQuadruped.lie` directly and asserts that quadruped act lie compiles its posture keys.
