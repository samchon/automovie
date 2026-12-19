# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.baulk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the keyed legged-pose declaration for bracing back and down against forward travel; the compiler fits the braced support.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls shift with literal back 0.12 m and down 0.02 m values, without computing traction or force.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.baulk: Returns the keyed legged-pose declaration for bracing back and down against forward travel; the compiler fits the braced support. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `baulk`) exercises `AutoMovieMotionEquine.baulk` directly and asserts that equine act baulk compiles over its authored phases.
