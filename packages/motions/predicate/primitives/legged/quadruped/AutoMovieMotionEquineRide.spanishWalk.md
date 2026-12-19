# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.spanishWalk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged swing summary swinging each foreleg forward 60 degrees with straight limbs over the walk; the compiler fits footfalls and swing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes a literal swing record naming the two fore effectors, turn -60 and straight true around the authored window, without computing leg paths.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquineRide.spanishWalk` keeps its promise: Returns a legged swing summary swinging each foreleg forward 60 degrees with straight limbs over the walk; the compiler fits footfalls and swing. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
