# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.waterSki

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a deck glide with both hands taking the tow handle through waterGlide and CARRIED_GLIDE; the compiler solves the towed stance and grips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls waterGlide with the authored params and literal towHeld cue name, reading no ski or boat state.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleRiding.waterSki` keeps its promise: Composes a deck glide with both hands taking the tow handle through waterGlide and CARRIED_GLIDE; the compiler solves the towed stance and grips. The namespace SDK cases in `packages/motions/src/executable/cases/feature/rideFeatures.ts` (ride-motorcycle-seated) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
