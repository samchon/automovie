# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.hop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a steps program lifting both fores together then the hinds in sequence; the compiler solves the hopping strides.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal sequence with paired fores at pitch 6 and single hinds from the authored count and stride length, without footfall timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.hop: Returns a steps program lifting both fores together then the hinds in sequence; the compiler solves the hopping strides. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `hop`) exercises `AutoMovieMotionEquine.hop` directly and asserts that equine act hop compiles over its authored phases.
