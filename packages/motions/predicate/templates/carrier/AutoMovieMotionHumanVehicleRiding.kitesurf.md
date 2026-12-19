# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.kitesurf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a deck glide with both hands taking the kite bar through waterGlide and CARRIED_GLIDE; the compiler solves the pull-response stance and grips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes the authored glide params to waterGlide with the literal barHeld cue name, without computing kite or deck motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.kitesurf: Composes a deck glide with both hands taking the kite bar through waterGlide and CARRIED_GLIDE; the compiler solves the pull-response stance and grips. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding kitesurf refuses an unstaged kiteboard") exercises `AutoMovieMotionHumanVehicleRiding.kitesurf` directly and asserts that vehicle riding kitesurf refuses an unstaged kiteboard.
