# src/templates/interaction/grappling/AutoMovieMotionGrappling.ts#AutoMovieMotionGrappling.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`hold` returns one act: the holds arrive, close, last, let go and the ends come back, with `lasts: null` keeping them to the end of the staging.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Holds, times, stance and returns are inputs; the function adds no number and no policy of its own.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionGrappling.test.ts` plays `hold` covering sequence, `lasts` by seconds, instant, and `null`, non-null `closes`, `stance` with bearings, `lead: 0` and `lead: 1`, and returns through the SDK. `AutoMovieMotionGrappling.manner.test.ts` plays `hold` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required grips and return met.

- satisfied: true
