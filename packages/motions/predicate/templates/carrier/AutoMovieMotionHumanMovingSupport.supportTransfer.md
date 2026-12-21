# src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.supportTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Boarding declares a `board` transfer onto both live foot targets between `lead` and `boarded` and exposes an interrupt window into `rideMovingSupport` starting at `boarded`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanMovingSupport.supportTransfer binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"boarding retains both live foot targets and refuses the missing deck"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.test.ts` verifies `AutoMovieMotionHumanMovingSupport.supportTransfer` emits a `board` operand from `lead` to `boarded` with a `rideMovingSupport` interrupt at `boarded`, and runs it through `AutoMovieCompiler.motion.prepare` without staging `deck`, verifying a refusal with a non-empty path naming `"deck"`. Boarding a staged deck is not exercised by this unit test.
