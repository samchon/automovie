# src/primitives/entity/aquatic/AutoMovieMotionJellyfish.ts#AutoMovieMotionJellyfish.pulse

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a straight jet course with repeated bell pulses; the compiler integrates pulse timing and travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the pulse props into a literal jet command, without evaluating contraction, refill or coast motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionJellyfish.pulse: Returns an entity movement declaring a straight jet course with repeated bell pulses; the compiler integrates pulse timing and travel. The public SDK test `packages/motions/src/primitives/entity/aquatic/AutoMovieMotionJellyfish.test.ts` ("a ${name}'s pulses drive it along the course and name their phases", name `jellyfish`) exercises `AutoMovieMotionJellyfish.pulse` directly and asserts that a jellyfish's pulses drive it along the course and name their phases.
