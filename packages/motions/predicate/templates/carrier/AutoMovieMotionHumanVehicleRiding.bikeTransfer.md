# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.bikeTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a stopped bicycle mount or dismount from the authored mode with declared saddle support and race-line keep-clear; the compiler solves the transfer.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Chooses bicycleMount or bicycleDismount by the mode flag and forwards the context params, constructing no bicycle or ground placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.bikeTransfer: Composes a stopped bicycle mount or dismount from the authored mode with declared saddle support and race-line keep-clear; the compiler solves the transfer. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding bikeTransfer refuses an unstaged bicycle mount") exercises `AutoMovieMotionHumanVehicleRiding.bikeTransfer` directly and asserts that vehicle riding bikeTransfer refuses an unstaged bicycle mount.
