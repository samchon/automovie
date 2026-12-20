# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.unicycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A seated ride supports the pelvis while each ball of the foot follows its live pedal until action end.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.unicycle binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A seated ride supports the pelvis while each ball of the foot follows its live pedal until action end. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding unicycle refuses an unstaged unicycle") calls `AutoMovieMotionHumanVehicleRiding.unicycle` on the `saddle`, `leftPedal` and `rightPedal` sites of prop `unicycle`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case rides a staged unicycle, so the ride itself is unmeasured.
