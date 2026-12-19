# src/primitives/entity/aquatic/AutoMovieMotionJellyfish.ts#AutoMovieMotionJellyfish.pulse

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a straight jet course with repeated bell pulses; the compiler integrates pulse timing and travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the pulse props into a literal jet command, without evaluating contraction, refill or coast motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionJellyfish.pulse` keeps its promise: Returns an entity movement declaring a straight jet course with repeated bell pulses; the compiler integrates pulse timing and travel. The SDK test coverage in `packages/motions/src/primitives/entity/aquatic/AutoMovieMotionJellyfish.test.ts` (AutoMovieMotionJellyfish.test) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
