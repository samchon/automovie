# src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.birds

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a steered group plan whose goal is the provided guide course; the compiler makes the flock follow that guide.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Unpacks guide and forwards the remaining flock fields plus goal guide into plan, without computing wake offsets or paths.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFlock.birds: Returns a steered group plan whose goal is the provided guide course; the compiler makes the flock follow that guide. The public SDK test `packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.test.ts` ("birds follows a guide course with one body per authored bird") exercises `AutoMovieMotionFlock.birds` directly and asserts that birds follows a guide course with one body per authored bird.
