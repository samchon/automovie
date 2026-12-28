# src/primitives/outside/AutoMovieMotionYield.ts#AutoMovieMotionYield.give

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the frames and joints with their sizes, when it is farthest, how long it stays and when it is back, as one addition over whatever else the body does (`AutoMovieMotionYield.ts:46-74`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The keys 0, 1, 1, 0 at the authored moments are the shape of a give and return; no value is derived from a body. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionYield.test.ts` plays `give` through the public SDK covering a joint with a hold, a frame without one, multiple targets with a follower `delay`, preservation of an active contact during yield, clamping of an excess coordinate size at joint limits, and reporting of an unreachable frame yield via `report: ["removed"]`. `AutoMovieMotionYield.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true
