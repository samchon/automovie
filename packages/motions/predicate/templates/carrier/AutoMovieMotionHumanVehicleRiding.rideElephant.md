# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideElephant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines a riding phase with an astride seat operation on the moved animal through CARRIED_RIDE; the compiler solves the seated carry.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds a literal riding duration phase and forwards the authored seat parameters with posture astride, without deriving the saddle site.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleRiding.rideElephant` keeps its promise: Combines a riding phase with an astride seat operation on the moved animal through CARRIED_RIDE; the compiler solves the seated carry. The namespace SDK cases in `packages/motions/src/executable/cases/feature/rideFeatures.ts` (ride-motorcycle-seated) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
