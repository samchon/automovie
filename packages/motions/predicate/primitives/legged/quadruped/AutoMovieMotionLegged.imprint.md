# src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.imprint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a surface movement declaring lasting footprints pressed by chosen stances of a legged source; the compiler imprints them in the ground.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored imprint source and contact stances in a literal displacement record, without checking foot contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionLegged.imprint` keeps its promise: Returns a surface movement declaring lasting footprints pressed by chosen stances of a legged source; the compiler imprints them in the ground. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
