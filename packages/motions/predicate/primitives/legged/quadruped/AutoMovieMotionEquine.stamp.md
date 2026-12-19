# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stamp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed stand declaration lifting one hoof 0.12 m and striking it down where it stood; the compiler fits the stamp.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with literal reach y 0.12 and zero bear share for the named limb, without ground-contact solving.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.stamp: Returns a keyed stand declaration lifting one hoof 0.12 m and striking it down where it stood; the compiler fits the stamp. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `stamp`) exercises `AutoMovieMotionEquine.stamp` directly and asserts that equine act stamp compiles over its authored phases.
