# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMotorcycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rider follows the motorcycle lean astride paired rigid pegs and reaches both bar grips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.rideMotorcycle binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rider follows the motorcycle lean astride paired rigid pegs and reaches both bar grips. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding rideMotorcycle refuses an unstaged motorcycle") calls `AutoMovieMotionHumanVehicleRiding.rideMotorcycle` on the seat, footrest and grip sites of prop `bike`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case rides a staged motorcycle with this action (`ride-motorcycle-seated` plays `rideSeated`), so the ride itself is unmeasured.
