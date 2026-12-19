# src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.shake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration holding a square stand while selected links roll about their twist axes; the compiler animates the shake.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds literal stand keys at the authored window start and end plus a one-element shake list holding that window, without evaluating roll angles.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionQuadruped.shake: Returns a legged-pose declaration holding a square stand while selected links roll about their twist axes; the compiler animates the shake. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("quadruped act %s compiles its posture keys", row `shake`) exercises `AutoMovieMotionQuadruped.shake` directly and asserts that quadruped act shake compiles its posture keys.
