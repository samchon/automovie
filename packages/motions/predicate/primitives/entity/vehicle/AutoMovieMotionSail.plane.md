# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.plane

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a planing hull condition over a film span; the compiler solves its planing motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored planing course props into a literal planing course, without computing wetted length or trim.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionSail.plane` keeps its promise: Returns an entity movement declaring a planing hull condition over a film span; the compiler solves its planing motion. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
