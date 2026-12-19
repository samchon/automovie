# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.foot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the authored foot side when named and otherwise the performer's dominant foot from AutoMovieMotionHumanDominance.of(context); the Motion compiler applies the resulting side.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDominance.foot reads of(context) and falls back through the authored argument, with no foot geometry, timing or contact computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanDominance.foot declares the dominant foot for a context, following the hand unless the context names the foot. The public SDK tests in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.test.ts check the default, left-hander and partner-reader outcomes through the public SDK.
