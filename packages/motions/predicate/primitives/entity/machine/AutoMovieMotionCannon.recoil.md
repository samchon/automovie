# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.recoil

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing the cannon and declaring recoil, optional held elevation, run-up track and wheel roll travels; the compiler solves the carriage motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Assembles literal travels and a minimum-jerk profile from the authored travel, run-up times and elevation without evaluating carriage pose or contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionCannon.recoil: Returns an entity movement placing the cannon and declaring recoil, optional held elevation, run-up track and wheel roll travels; the compiler solves the carriage motion. The public SDK test `packages/motions/src/primitives/entity/machine/AutoMovieMotionCannon.test.ts` ("cannon recoil declares the backward travel, elevation and return to battery") exercises `AutoMovieMotionCannon.recoil` directly and asserts that cannon recoil declares the backward travel, elevation and return to battery.
