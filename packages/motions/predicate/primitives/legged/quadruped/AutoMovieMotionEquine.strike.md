# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration striking with one foreleg from a 30-degree rear; the compiler fits the reaching leg and body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with literal rear keys carrying the authored world-frame foreleg reach and pitch 30, without solving contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.strike: Returns a keyed legged-pose declaration striking with one foreleg from a 30-degree rear; the compiler fits the reaching leg and body. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `strike`) exercises `AutoMovieMotionEquine.strike` directly and asserts that equine act strike compiles over its authored phases.
