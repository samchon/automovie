# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.slideStop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged slide summary sliding both hind hooves under the body to a halt; the compiler solves the stopping slide.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal slide record naming both hind effectors around the authored slide fields, computing no deceleration or path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquineRide.slideStop` keeps its promise: Returns a legged slide summary sliding both hind hooves under the body to a halt; the compiler solves the stopping slide. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
