# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.ears

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed stand declaration carrying the authored left and right ear directions for a held ear pose; the compiler fits the ears.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Aim selects cited EQUINE_EARS vectors by requested direction and mirrors the right ear's x, then declareEquineAct writes literal keys without solving ear posture.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineFace.ears: Returns a keyed stand declaration carrying the authored left and right ear directions for a held ear pose; the compiler fits the ears. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine face %s compiles its authored expression", row `ears`) exercises `AutoMovieMotionEquineFace.ears` directly and asserts that equine face ears compiles its authored expression.
