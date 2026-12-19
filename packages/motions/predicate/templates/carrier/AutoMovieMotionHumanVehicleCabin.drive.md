# src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.drive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the seated ride, steering-rim grip, mirror look and selector swing through operateCabin and CARRIED_RIDE; the compiler solves the cabin performance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes the authored wheel, mirror and selector references with literal scan and stroke cue names to operateCabin, which only assembles operand declarations.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleCabin.drive: Composes the seated ride, steering-rim grip, mirror look and selector swing through operateCabin and CARRIED_RIDE; the compiler solves the cabin performance. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.test.ts` ("vehicle cabin drive refuses an unstaged car cabin") exercises `AutoMovieMotionHumanVehicleCabin.drive` directly and asserts that vehicle cabin drive refuses an unstaged car cabin.
