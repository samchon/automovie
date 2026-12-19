# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.slideStop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged slide summary sliding both hind hooves under the body to a halt; the compiler solves the stopping slide.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal slide record naming both hind effectors around the authored slide fields, computing no deceleration or path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquineRide.slideStop: Returns a legged slide summary sliding both hind hooves under the body to a halt; the compiler solves the stopping slide. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` ("equine ride slideStop compiles the hind hoof slide") exercises `AutoMovieMotionEquineRide.slideStop` directly and asserts that equine ride slideStop compiles the hind hoof slide.
