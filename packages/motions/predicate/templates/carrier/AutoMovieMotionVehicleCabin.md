# src/templates/carrier/AutoMovieMotionVehicleCabin.ts#AutoMovieMotionVehicleCabin.operate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`operate` returns one act: the body's course over the controls, the joints' values, the aims and the returns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats, contacts, joint values, aims and bearings are inputs; the function only maps beat names to moments.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionVehicleCabin.test.ts` plays `operate` both with empty and with populated `aims` and `bearings`, observing beat moments, driven joint values, and kept contacts through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
