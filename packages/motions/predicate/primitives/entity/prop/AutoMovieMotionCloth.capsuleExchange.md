# src/primitives/entity/prop/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.capsuleExchange

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement pairing the capsule prop body with the pinned cloth patch; the compiler simulates cloth-contact exchange.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal entry body from the prop, frame, velocity, spin and cloth start and forwards the remaining cloth data unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionCloth.capsuleExchange: Returns a rigid movement pairing the capsule prop body with the pinned cloth patch; the compiler simulates cloth-contact exchange. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionCloth.test.ts` ("a capsule runs into a pinned patch, moves it and is slowed") exercises `AutoMovieMotionCloth.capsuleExchange` directly and asserts that a capsule runs into a pinned patch, moves it and is slowed.
