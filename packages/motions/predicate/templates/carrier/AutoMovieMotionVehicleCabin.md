# src/templates/carrier/AutoMovieMotionVehicleCabin.ts#AutoMovieMotionVehicleCabin.operate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`operate` returns one act: the body's course over the controls, the joints' values, the aims and the returns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats, contacts, joint values, aims and bearings are inputs; the function only maps beat names to moments.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionVehicleCabin.test.ts` plays `operate` both with empty and with populated `aims` and `bearings`, observing beat moments, driven joint values, and kept contacts through the SDK. `AutoMovieMotionVehicleCabin.manner.test.ts` plays `operate` under a manner with two seeds, two skill table values, outside-id preservation, and grip/return checks. The case with `aims` reads the bar and the grip but never the watching body, so the effect of `aims` is not observed.

- satisfied: false
