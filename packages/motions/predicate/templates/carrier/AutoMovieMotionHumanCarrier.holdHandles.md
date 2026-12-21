# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.holdHandles

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both moving handles stay gripped for the total duration less the two authored transition intervals.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanCarrier.holdHandles binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"holdHandles refuses the unstaged cart"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` runs `AutoMovieMotionHumanCarrier.holdHandles` through `AutoMovieCompiler.motion.prepare` without staging `cart` and verifies the compiler refuses with a non-empty path naming `"cart"`. Holding the handles of a staged carrier is not exercised by this unit test.
