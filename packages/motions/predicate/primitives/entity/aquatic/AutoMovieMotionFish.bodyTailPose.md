# src/primitives/entity/aquatic/AutoMovieMotionFish.ts#AutoMovieMotionFish.bodyTailPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement that plays the transverse wave on the fish's own hinges at a fixed placement; the compiler poses the body chain.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds placement course and wave travel literals from the entity, hinges, amplitudes, plane and start/end fields, computing no link angle.

For a model-bound wave the declaration supplies the named length dimension, ordered hinges and wavelength ratio. The compiler measures the stations and evaluates the specified quadratic amplitude envelope. The SDK test compares every hinge against an independently supplied wave at five instants.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFish.bodyTailPose: Returns an entity movement that plays the transverse wave on the fish's own hinges at a fixed placement; the compiler poses the body chain. The public SDK test `packages/motions/src/primitives/entity/aquatic/AutoMovieMotionFish.test.ts` ("the body-and-tail pose swims the stock fish archetype on its own hinges") exercises `AutoMovieMotionFish.bodyTailPose` directly and asserts that the body-and-tail pose swims the stock fish archetype on its own hinges.
