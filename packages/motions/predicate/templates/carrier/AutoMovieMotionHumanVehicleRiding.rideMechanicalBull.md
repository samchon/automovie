# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMechanicalBull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines approach and handle-held phases with an astride ride and one-hand grip through CARRIED_RIDE; the compiler solves the bull ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Packs literal approach and duration phases, astride ride props and gripOn record with time handleHeld take false from authored params, without computing saddle tilt.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.rideMechanicalBull: Combines approach and handle-held phases with an astride ride and one-hand grip through CARRIED_RIDE; the compiler solves the bull ride. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding rideMechanicalBull refuses an unstaged bull") calls `AutoMovieMotionHumanVehicleRiding.rideMechanicalBull` on the `saddle` and `handle` sites of prop `bull` with the right hand, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case rides a staged bull, so the ride itself is unmeasured.
