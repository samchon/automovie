# src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.walk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged movement with a single walk gait table built from the supplied species rows; the compiler plans footfalls and body fitting.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes literal table limbs, phases at zero and half, follow and hysteresis fields from the props, without stepping or pose fitting.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionBird.walk` keeps its promise: Returns a legged movement with a single walk gait table built from the supplied species rows; the compiler plans footfalls and body fitting. The SDK test coverage in `packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.test.ts` (the bird flight flaps and bounds the stock bird archetype on its own hinges) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
