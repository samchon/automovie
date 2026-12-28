# src/templates/interaction/handling/AutoMovieMotionToolUse.ts#AutoMovieMotionToolUse.useTool

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`useTool` returns one act that comes to the work, repeats the stroke and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stroke, its period and count and the places are inputs.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionToolUse.test.ts` plays `useTool` with `returns` and `returns: null`, and empty and non-empty `touches` through the SDK. `AutoMovieMotionToolUse.manner.test.ts` plays `useTool` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required stroke places and return met. A play case reads the compiled bearing of stated `bearings`, and another states `balanced` and reads every balance row met (`src/internal/test/staging/armBase.ts`).

- satisfied: true
