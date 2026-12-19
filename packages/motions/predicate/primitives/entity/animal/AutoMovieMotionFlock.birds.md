# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.birds

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a steered group plan whose goal is the provided guide course; the compiler makes the flock follow that guide.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Unpacks guide and forwards the remaining flock fields plus goal guide into plan, without computing wake offsets or paths.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFlock.birds` keeps its promise: Returns a steered group plan whose goal is the provided guide course; the compiler makes the flock follow that guide. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
