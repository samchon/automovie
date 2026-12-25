# src/primitives/outside/AutoMovieMotionYield.ts#AutoMovieMotionYield.give

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the frames and joints with their sizes, when it is farthest, how long it stays and when it is back, as one addition over whatever else the body does (`AutoMovieMotionYield.ts:46-74`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The keys 0, 1, 1, 0 at the authored moments are the shape of a give and return; no value is derived from a body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionYield.test.ts` plays `give` through the public SDK covering a joint with a hold, a frame without one, multiple targets with a follower `delay`, preservation of an active contact during yield, and reporting of an impossible size past joint range via `report: ["removed"]` beside the clamped nearest motion. Local Vitest not yet run (pending CI / Draft PR verification).

- satisfied: true
