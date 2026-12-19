# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.school

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a steered group plan confined by authored floor and ceiling depths; the compiler keeps the fish within those bounds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Renames bottom and surface to the plan's floor and ceiling fields, leaving all steering values unchanged and computing no motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFlock.school: Returns a steered group plan confined by authored floor and ceiling depths; the compiler keeps the fish within those bounds. The public SDK test `packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.test.ts` ("school keeps every fish between its floor and ceiling") exercises `AutoMovieMotionFlock.school` directly and asserts that school keeps every fish between its floor and ceiling.
