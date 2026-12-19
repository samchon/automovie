# src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.walk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged movement with a single walk gait table built from the supplied species rows; the compiler plans footfalls and body fitting.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes literal table limbs, phases at zero and half, follow and hysteresis fields from the props, without stepping or pose fitting.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionBird.walk: Returns a legged movement with a single walk gait table built from the supplied species rows; the compiler plans footfalls and body fitting. The public SDK test `packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.test.ts` ("the stock pigeon plants each foot with course origin z=%s") exercises `AutoMovieMotionBird.walk` directly and asserts that the stock pigeon plants each foot with course origin z=%s.
