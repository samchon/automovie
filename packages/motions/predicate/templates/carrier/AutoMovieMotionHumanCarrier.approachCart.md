# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.approachCart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An authored walking station precedes a simultaneous reach to both handles. The compiler must admit each grip at the closing cue.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanCarrier.approachCart binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"approachCart refuses the unstaged cart"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` runs `AutoMovieMotionHumanCarrier.approachCart` through `AutoMovieCompiler.motion.prepare` without staging `cart` and verifies the compiler refuses with a non-empty path naming `"cart"`. Playing an approach to a staged cart is not exercised by this unit test.
