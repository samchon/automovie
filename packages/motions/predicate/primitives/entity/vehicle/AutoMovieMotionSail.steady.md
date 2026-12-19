# src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.steady

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a sail course on one heading with entity and film window; the compiler solves wind-driven hull motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored course fields into a literal sail course alongside the entity, start and end, without computing leeway or heel.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionSail.steady` keeps its promise: Returns an entity movement declaring a sail course on one heading with entity and film window; the compiler solves wind-driven hull motion. The SDK test coverage in `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.test.ts` (a hull on a beam reach sails ahead and makes leeway downwind) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
