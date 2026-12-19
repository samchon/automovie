# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.school

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a steered group plan confined by authored floor and ceiling depths; the compiler keeps the fish within those bounds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Renames bottom and surface to the plan's floor and ceiling fields, leaving all steering values unchanged and computing no motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFlock.school` keeps its promise: Returns a steered group plan confined by authored floor and ceiling depths; the compiler keeps the fish within those bounds. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
