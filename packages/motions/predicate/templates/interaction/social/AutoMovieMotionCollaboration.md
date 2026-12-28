# src/templates/interaction/social/AutoMovieMotionCollaboration.ts#AutoMovieMotionCollaboration.bucketBrigadePass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`bucketBrigadePass` combines `rest`, `pickUp`, `handOver` and `putDown` in one act. A supplied support bears each item from the beginning of the line until its lift. Each transfer waits for the holder to finish the preceding step and the next holder to return.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function orders the steps from the authored line and takes every place, time and pose from it; which holder is free follows from the list itself.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCollaboration.test.ts` checks that a waiting item remains at its source with either body order and plays both the single-pass and two-change relay transfers through the SDK. `AutoMovieMotionCollaboration.manner.test.ts` plays `bucketBrigadePass` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required grip continuity and placement met. With stated `bearings` and `balanced`, "the relay balances the moving first arm over its weighted base through the last return" reads every balance answer as met from `begin` to `end` (`src/internal/test/staging/armBase.ts`).

- satisfied: true
