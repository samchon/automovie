# src/primitives/entity/aquatic/AutoMovieMotionFish.ts#AutoMovieMotionFish.bodyTailPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement that plays the transverse wave on the fish's own hinges at a fixed placement; the compiler poses the body chain.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds placement course and wave travel literals from the entity, hinges, amplitudes, plane and start/end fields, computing no link angle.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFish.bodyTailPose` keeps its promise: Returns an entity movement that plays the transverse wave on the fish's own hinges at a fixed placement; the compiler poses the body chain. The SDK test coverage in `packages/motions/src/primitives/entity/aquatic/AutoMovieMotionFish.test.ts` (the body-and-tail pose swims the stock fish archetype on its own hinges) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
