# src/primitives/legged/amphibian/AutoMovieMotionFrog.ts#AutoMovieMotionFrog.hop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a repeated spring-mass hop course; the compiler publishes each touchdown, takeoff and apex and solves the frog's motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored hop parameters in a literal course record, performing no spring or ballistic computation.
