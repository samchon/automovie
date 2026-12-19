# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.kitesurf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a deck glide with both hands taking the kite bar through waterGlide and CARRIED_GLIDE; the compiler solves the pull-response stance and grips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes the authored glide params to waterGlide with the literal barHeld cue name, without computing kite or deck motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.kitesurf: Composes a deck glide with both hands taking the kite bar through waterGlide and CARRIED_GLIDE; the compiler solves the pull-response stance and grips. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding kitesurf refuses an unstaged kiteboard") calls `AutoMovieMotionHumanVehicleRiding.kitesurf` with the feet and grips on sites of prop `deck` and a 120 N pull toward prop `boat`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case kitesurfs on a staged board, so the ride itself is unmeasured.
