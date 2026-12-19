# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration with keys for standing, falling to a side, lying still and rising over the authored trajectory; the compiler fits the fall.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds literal key times by adding authored drop, still and rise durations to the start and trajectory end, selecting side posture names from the side, without integrating the body.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.fall: Returns a legged-pose declaration with keys for standing, falling to a side, lying still and rising over the authored trajectory; the compiler fits the fall. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `fall`) exercises `AutoMovieMotionEquine.fall` directly and asserts that equine act fall compiles over its authored phases.
