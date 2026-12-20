# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.windsurf

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The loaded board carries both soles through approach and boomHeld.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.windsurf binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The loaded board carries both soles through approach and boomHeld. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding windsurf refuses an unstaged windsurf board") calls `AutoMovieMotionHumanVehicleRiding.windsurf` with the feet and grips on sites of prop `deck` and a 120 N pull toward prop `boat`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case windsurfs on a staged board, so the ride itself is unmeasured.
