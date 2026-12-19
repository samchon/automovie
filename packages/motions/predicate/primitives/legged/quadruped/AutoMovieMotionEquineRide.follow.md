# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a legged movement trajectory following the mare at the authored side offset; the compiler keeps the foal beside the leader.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal beside trajectory whose offset x is signed from side and whose z is the authored back value, with no formation solving.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquineRide.follow` keeps its promise: Returns a legged movement trajectory following the mare at the authored side offset; the compiler keeps the foal beside the leader. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
