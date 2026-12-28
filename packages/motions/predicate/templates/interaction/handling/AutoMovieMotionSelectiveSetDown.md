# src/templates/interaction/handling/AutoMovieMotionSelectiveSetDown.ts#AutoMovieMotionSelectiveSetDown.stage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`stage` returns one act that takes and stows the first thing, takes the second one and puts only that one down.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function chains the four parts; their places, times and grips are the author's.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSelectiveSetDown.test.ts` plays `stage` with `stance: UNSTATED` and stated stances, `closes: null` and closing members, and `holds: null` and finite `holds` through the SDK. `AutoMovieMotionSelectiveSetDown.manner.test.ts` plays `stage` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required stowing and set-down met.

- satisfied: true
