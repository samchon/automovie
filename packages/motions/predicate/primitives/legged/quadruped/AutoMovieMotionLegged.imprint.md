# src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.imprint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a surface movement declaring lasting footprints pressed by chosen stances of a legged source; the compiler imprints them in the ground.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored imprint source and contact stances in a literal displacement record, without checking foot contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionLegged.imprint: Returns a surface movement declaring lasting footprints pressed by chosen stances of a legged source; the compiler imprints them in the ground. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("legged imprint compiles a footprint surface from the walk") exercises `AutoMovieMotionLegged.imprint` directly and asserts that legged imprint compiles a footprint surface from the walk.
