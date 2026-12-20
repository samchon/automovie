# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.regrasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One regrip operation carries the named in-hand move through regrasped without a placement.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFingerActs.regrasp binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFingerActs.regrasp: Motion template. It composes a `custodyRegrip` operand carrying the chosen in-hand move—twist, shift, roll, stow or pass—over the authored duration, decisive at `regrasped`. The feature case `finger-regrasp-twist` in `packages/motions/src/executable/cases/feature/fingerFeatures.ts` stages a stock pen already held at its `grip` in the right hand of an average performer. It plays `regrasp` with a 90° twist about the grip over 0.6 s, and requires the right hand's grip on the pen to stay open from the film's start to `regrasped`. It does not measure the pen's turn, so the twist itself is unmeasured. Only the in-hand custody through it is checked.
