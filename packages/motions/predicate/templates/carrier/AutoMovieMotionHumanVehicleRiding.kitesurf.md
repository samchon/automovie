# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.kitesurf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a deck glide with both hands taking the kite bar through waterGlide and CARRIED_GLIDE; the compiler solves the pull-response stance and grips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes the authored glide params to waterGlide with the literal barHeld cue name, without computing kite or deck motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanVehicleRiding.kitesurf` keeps its promise: Composes a deck glide with both hands taking the kite bar through waterGlide and CARRIED_GLIDE; the compiler solves the pull-response stance and grips. The namespace SDK cases in `packages/motions/src/executable/cases/feature/rideFeatures.ts` (ride-motorcycle-seated) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
