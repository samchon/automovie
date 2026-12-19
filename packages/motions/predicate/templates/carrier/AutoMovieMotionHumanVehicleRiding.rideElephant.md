# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideElephant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines a riding phase with an astride seat operation on the moved animal through CARRIED_RIDE; the compiler solves the seated carry.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds a literal riding duration phase and forwards the authored seat parameters with posture astride, without deriving the saddle site.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.rideElephant: Combines a riding phase with an astride seat operation on the moved animal through CARRIED_RIDE; the compiler solves the seated carry. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding rideElephant refuses an unstaged elephant saddle") calls `AutoMovieMotionHumanVehicleRiding.rideElephant` on the `saddle` site of prop `elephant`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case rides a staged elephant, so the ride itself is unmeasured.
