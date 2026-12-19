# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.bow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a keyed legged-pose declaration with one foreleg stretched forward and the other knelt; the compiler fits the bow.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls declareEquineAct with literal kneel keys carrying a rest-frame reach to the authored stretch point, without solving the leg.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.bow: Returns a keyed legged-pose declaration with one foreleg stretched forward and the other knelt; the compiler fits the bow. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `bow`) exercises `AutoMovieMotionEquine.bow` directly and asserts that equine act bow compiles over its authored phases.
