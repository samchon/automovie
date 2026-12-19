# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.windsurf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a deck glide with both hands taking the boom through waterGlide and CARRIED_GLIDE; the compiler solves stance, pull response and grips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored glide params to waterGlide with the literal boomHeld cue name, reading no board or wind state.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleRiding.windsurf` keeps its promise: Composes a deck glide with both hands taking the boom through waterGlide and CARRIED_GLIDE; the compiler solves stance, pull response and grips. The namespace SDK cases in `packages/motions/src/executable/cases/feature/rideFeatures.ts` (ride-motorcycle-seated) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
