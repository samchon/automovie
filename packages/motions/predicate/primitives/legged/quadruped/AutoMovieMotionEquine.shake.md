# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration with neck and trunk shakes at three cycles a second over planted hooves; the compiler animates the shivering body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal keyed request with empty keys and two shake records carrying amplitudes 25 and 6 at rate 3, without sampling rotations.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.shake: Returns a keyed legged-pose declaration with neck and trunk shakes at three cycles a second over planted hooves; the compiler animates the shivering body. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `shake`) exercises `AutoMovieMotionEquine.shake` directly and asserts that equine act shake compiles over its authored phases.
