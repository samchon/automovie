# src/primitives/entity/aquatic/AutoMovieMotionSquid.ts#AutoMovieMotionSquid.jet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring mantle-pulse jetting with an optional reversal; the compiler solves the jet course.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns the literal jet course record carrying the authored props unchanged, with no thrust or position computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionSquid.jet: Returns an entity movement declaring mantle-pulse jetting with an optional reversal; the compiler solves the jet course. The public SDK test `packages/motions/src/primitives/entity/aquatic/AutoMovieMotionJellyfish.test.ts` ("a ${name}'s pulses drive it along the course and name their phases", name `squid`) exercises `AutoMovieMotionSquid.jet` directly and asserts that a squid's pulses drive it along the course and name their phases.
