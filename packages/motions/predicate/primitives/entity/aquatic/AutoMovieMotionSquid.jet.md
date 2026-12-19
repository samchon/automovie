# src/primitives/entity/aquatic/AutoMovieMotionSquid.ts#AutoMovieMotionSquid.jet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring mantle-pulse jetting with an optional reversal; the compiler solves the jet course.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns the literal jet course record carrying the authored props unchanged, with no thrust or position computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionSquid.jet` keeps its promise: Returns an entity movement declaring mantle-pulse jetting with an optional reversal; the compiler solves the jet course. The SDK test coverage in `packages/motions/src/primitives/entity/aquatic/AutoMovieMotionJellyfish.test.ts` (AutoMovieMotionJellyfish.test) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
