# src/templates/interaction/grappling/AutoMovieMotionGrappling.ts#AutoMovieMotionGrappling.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`hold` returns one act: the holds arrive, close, last, let go and the ends come back, with `lasts: null` keeping them to the end of the staging.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Holds, times, stance and returns are inputs; the function adds no number and no policy of its own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionGrappling.test.ts` plays `hold` covering sequence, `lasts` by seconds, instant, and `null`, non-null `closes`, `stance` with bearings, `lead: 0` and `lead: 1`, and returns through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
