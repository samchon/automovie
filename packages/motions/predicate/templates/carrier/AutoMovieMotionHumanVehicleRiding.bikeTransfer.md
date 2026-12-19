# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.bikeTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a stopped bicycle mount or dismount from the authored mode with declared saddle support and race-line keep-clear; the compiler solves the transfer.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Chooses bicycleMount or bicycleDismount by the mode flag and forwards the context params, constructing no bicycle or ground placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleRiding.bikeTransfer` keeps its promise: Composes a stopped bicycle mount or dismount from the authored mode with declared saddle support and race-line keep-clear; the compiler solves the transfer. The namespace SDK cases in `packages/motions/src/executable/cases/feature/rideFeatures.ts` (ride-motorcycle-seated) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
