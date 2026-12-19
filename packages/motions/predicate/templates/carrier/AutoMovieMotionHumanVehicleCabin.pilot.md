# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.pilot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the seated ride, yoke grip, instrument look and throttle swing through operateCabin and CARRIED_RIDE; the compiler solves the cockpit performance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored yoke, instrument and throttle references with literal instrumentScan and adjustThrottle cue names, adding no control solve.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleCabin.pilot: Composes the seated ride, yoke grip, instrument look and throttle swing through operateCabin and CARRIED_RIDE; the compiler solves the cockpit performance. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.test.ts` ("vehicle cabin pilot refuses an unstaged aircraft cabin") calls `AutoMovieMotionHumanVehicleCabin.pilot` with the yoke and throttle named as sites of prop `aircraft`, the instrument at its root, and the seat and pedals on prop `car`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case pilots a staged aircraft, so the piloting itself is unmeasured.
