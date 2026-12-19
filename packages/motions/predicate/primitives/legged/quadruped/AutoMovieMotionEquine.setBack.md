# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.setBack

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration for sitting on the hocks against a rope and standing again; the compiler fits the support and pitch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with literal stand keys carrying the authored pitch and stop flag, without solving the set-back pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.setBack: Returns a keyed legged-pose declaration for sitting on the hocks against a rope and standing again; the compiler fits the support and pitch. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `setBack`) exercises `AutoMovieMotionEquine.setBack` directly and asserts that equine act setBack compiles over its authored phases.
