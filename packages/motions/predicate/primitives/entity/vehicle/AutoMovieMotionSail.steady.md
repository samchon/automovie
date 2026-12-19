# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.steady

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a sail course on one heading with entity and film window; the compiler solves wind-driven hull motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored course fields into a literal sail course alongside the entity, start and end, without computing leeway or heel.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionSail.steady: Returns an entity movement declaring a sail course on one heading with entity and film window; the compiler solves wind-driven hull motion. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.test.ts` ("a hull on a beam reach sails ahead and makes leeway downwind") exercises `AutoMovieMotionSail.steady` directly and asserts that a hull on a beam reach sails ahead and makes leeway downwind.
