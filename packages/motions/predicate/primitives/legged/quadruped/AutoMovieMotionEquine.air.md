# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.air

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the rearing l-legged pose declaration for the pesade or levade at its authored air pitch; the compiler fits the high forehand.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Selects the literal pesade 45 or levade 32.5 degree constant from the requested air and delegates to rear, without simulating balance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.air: Returns the rearing l-legged pose declaration for the pesade or levade at its authored air pitch; the compiler fits the high forehand. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `air`) exercises `AutoMovieMotionEquine.air` directly and asserts that equine act air compiles over its authored phases.
