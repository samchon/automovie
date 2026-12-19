# src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.recoil

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing the cannon and declaring recoil, optional held elevation, run-up track and wheel roll travels; the compiler solves the carriage motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Assembles literal travels and a minimum-jerk profile from the authored travel, run-up times and elevation without evaluating carriage pose or contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionCannon.recoil` keeps its promise: Returns an entity movement placing the cannon and declaring recoil, optional held elevation, run-up track and wheel roll travels; the compiler solves the carriage motion. The firing support is exercised with the staged field gun in `src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` cases `cannon-pull-lanyard` and `cannon-compose-drill`, which check the gun contact and firing order over the cannon primitives.
