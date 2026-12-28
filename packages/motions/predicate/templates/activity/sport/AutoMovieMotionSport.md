# src/templates/activity/sport/AutoMovieMotionSport.ts#AutoMovieMotionSport.implementHit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`implementHit` returns one act of the blow and the flight of the struck thing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The blow and the way the thing leaves are inputs; the speed of the end is left to the compiler.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSport.test.ts` plays `leaves` of type `place` and `speed`, bare and held implements (`grips`/`holds`), a `goes` course of the body, and `raises` ends through the SDK. `AutoMovieMotionFlying.manner.test.ts` plays `implementHit` under a manner with two seeds, two skill table values, outside-id preservation, and arrival/return checks. Both files state empty `bearings`, `balanced`, `named` and `free` and `root: null`, and no case states `hold` or `approach`, so these inputs inherited from the blow have no observed effect.

- satisfied: false
