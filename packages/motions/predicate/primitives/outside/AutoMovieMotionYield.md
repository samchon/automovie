# src/primitives/outside/AutoMovieMotionYield.ts#AutoMovieMotionYield.give

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the frames and joints with their sizes, when it is farthest, how long it stays and when it is back, as one addition over whatever else the body does (`AutoMovieMotionYield.ts:46-74`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The keys 0, 1, 1, 0 at the authored moments are the shape of a give and return; no value is derived from a body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionYield.test.ts:19-44` covers a joint with a hold and a frame without one. Unproven: a `delay` of a follower, several targets, a contact or wish that it must not break and the finding for a size that cannot be taken. Add those cases. The suite was not run in this review.

- satisfied: false
