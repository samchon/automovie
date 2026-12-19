# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.bikeTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a stopped bicycle mount or dismount from the authored mode with declared saddle support and race-line keep-clear; the compiler solves the transfer.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Chooses bicycleMount or bicycleDismount by the mode flag and forwards the context params, constructing no bicycle or ground placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.bikeTransfer: Composes a stopped bicycle mount or dismount from the authored mode with declared saddle support and race-line keep-clear; the compiler solves the transfer. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding bikeTransfer refuses an unstaged bicycle mount") calls `AutoMovieMotionHumanVehicleRiding.bikeTransfer` to mount bicycle `bike` on a line at the origin heading 0, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case mounts a staged bicycle, so the mount itself is unmeasured.
