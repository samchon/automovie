# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a released prop sliding upright along a support plane; the compiler simulates the sliding motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes a literal upright body with the release fields and attaches the authored plane, performing no friction or velocity integration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.slide: Returns a rigid movement declaring a released prop sliding upright along a support plane; the compiler simulates the sliding motion. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("slide moves an upright prop along its plane and holds its attitude") exercises `AutoMovieMotionProp.slide` directly and asserts that slide moves an upright prop along its plane and holds its attitude.
