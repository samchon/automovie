# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.write

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`write` returns one act that draws the mark from point to point on the surface and lifts the tip.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Points, times, turns and the lift are the author's; the tip is kept on the surface as the act documents.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHeldTool.test.ts` plays `write` with stated `lifts` and `lifts: null`, and with open and held turns through the SDK. `AutoMovieMotionHeldTool.manner.test.ts` plays `write` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required surface vertices and lift met. Every case states `stance: UNSTATED`, so the effect of `stance` is unobserved.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.workHeld

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`workHeld` returns one act: the tool is placed, the member meets the joint, works it, keeps it and lets it come back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Values, pace and every duration are inputs.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHeldTool.test.ts` plays `workHeld` with stated `position`, and `position: null` through the SDK. `AutoMovieMotionHeldTool.manner.test.ts` plays `workHeld` under a manner with drawn seeds and skill table values (including `worked` travel) while keeping the outside body unchanged and required pad contact and joint values met. Every case states `stance: UNSTATED`, so the effect of `stance` is unobserved.

- satisfied: false
