# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a released prop sliding upright along a support plane; the compiler simulates the sliding motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes a literal upright body with the release fields and attaches the authored plane, performing no friction or velocity integration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.slide` keeps its promise: Returns a rigid movement declaring a released prop sliding upright along a support plane; the compiler simulates the sliding motion. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
