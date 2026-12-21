# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.recoil

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing the cannon and declaring recoil, optional held elevation, run-up track and wheel roll travels; the compiler solves the carriage motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Assembles literal travels and a minimum-jerk profile from the authored travel, run-up times and elevation without evaluating carriage pose or contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two passing public SDK tests in `packages/motions/src/primitives/entity/machine/AutoMovieMotionCannon.test.ts` exercise `AutoMovieMotionCannon.recoil`:

- `"one plan schedules the return relative to the measured recoil end"` verifies scheduling the run-up relative to recoil end.
- `"recoil runs the carriage back its travel from the shot's momentum, braked evenly so a carriage twice as heavy takes twice as long, holds the laid elevation and runs up to battery"` verifies backward travel, mass-scaled braking time, held elevation, and return to battery.
