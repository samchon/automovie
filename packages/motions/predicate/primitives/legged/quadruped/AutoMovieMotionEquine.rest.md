# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rest

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed stand declaration resting one hind limb on its toe while the other bears the hindquarters; the compiler fits the support.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds literal stand keys with a rest-frame reach to z 0.05 and a zero bear share for the named side, without computing weight distribution.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.rest: Returns a keyed stand declaration resting one hind limb on its toe while the other bears the hindquarters; the compiler fits the support. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `rest`) exercises `AutoMovieMotionEquine.rest` directly and asserts that equine act rest compiles over its authored phases.
