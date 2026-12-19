# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged-pose declaration with keys for standing, falling to a side, lying still and rising over the authored trajectory; the compiler fits the fall.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares three spans, the authored drop, a wait of the authored still after the trajectory's end and the authored rise, with posture keys at shares of them, and selects the side posture name; AutoMovieMotionCompiler.leggedSpans lays the key times, so the primitive adds no seconds and integrates nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.fall: Returns a legged-pose declaration with keys for standing, falling to a side, lying still and rising over the authored trajectory; the compiler fits the fall. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `fall`) exercises `AutoMovieMotionEquine.fall` directly and asserts that equine act fall compiles over its authored phases.
