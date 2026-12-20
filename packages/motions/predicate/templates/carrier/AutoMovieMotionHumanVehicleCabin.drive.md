# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.drive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The left and right pedals move with the seat. The steering hand stays on the rim as the other hand reaches and turns the selector during the mirror check and shift.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleCabin.drive binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The left and right pedals move with the seat. The steering hand stays on the rim as the other hand reaches and turns the selector during the mirror check and shift. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.test.ts` ("vehicle cabin drive refuses an unstaged car cabin") calls `AutoMovieMotionHumanVehicleCabin.drive` with the seat, pedals, wheel and selector named as sites of prop `car` and the mirror at its root, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case drives a staged car, so the drive itself is unmeasured.
