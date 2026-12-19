# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.drive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the seated ride, steering-rim grip, mirror look and selector swing through operateCabin and CARRIED_RIDE; the compiler solves the cabin performance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes the authored wheel, mirror and selector references with literal scan and stroke cue names to operateCabin, which only assembles operand declarations.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleCabin.drive: Composes the seated ride, steering-rim grip, mirror look and selector swing through operateCabin and CARRIED_RIDE; the compiler solves the cabin performance. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.test.ts` ("vehicle cabin drive refuses an unstaged car cabin") calls `AutoMovieMotionHumanVehicleCabin.drive` with the seat, pedals, wheel and selector named as sites of prop `car` and the mirror at its root, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case drives a staged car, so the drive itself is unmeasured.
