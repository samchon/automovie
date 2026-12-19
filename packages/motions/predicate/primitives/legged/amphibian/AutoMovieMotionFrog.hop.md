# src/primitives/legged/amphibian/AutoMovieMotionFrog.ts#AutoMovieMotionFrog.hop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a repeated spring-mass hop course; the compiler publishes each touchdown, takeoff and apex and solves the frog's motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored hop parameters in a literal course record, performing no spring or ballistic computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFrog.hop: Returns an entity movement declaring a repeated spring-mass hop course; the compiler publishes each touchdown, takeoff and apex and solves the frog's motion. The public SDK test `packages/motions/src/primitives/legged/amphibian/AutoMovieMotionFrog.test.ts` ("hop bounces the frog on its spring for the authored hops") exercises `AutoMovieMotionFrog.hop` directly and asserts that hop bounces the frog on its spring for the authored hops.
