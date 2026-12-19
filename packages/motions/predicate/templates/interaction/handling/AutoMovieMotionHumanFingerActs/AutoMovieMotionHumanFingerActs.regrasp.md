# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.regrasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a `custodyRegrip` operand carrying the chosen in-hand move—twist, shift, roll, stow or pass—over the authored duration, decisive at `regrasped`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/finger-acts/fingerActsRegrasp.ts#fingerActsRegrasp`, which only constructs the literal regrip operand and binds it to the precompiled `REGRASP` template. The Motion compiler solves the hand, prop and digit motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFingerActs.regrasp: Motion template. It composes a `custodyRegrip` operand carrying the chosen in-hand move—twist, shift, roll, stow or pass—over the authored duration, decisive at `regrasped`. The feature case `finger-regrasp-twist` in `packages/motions/src/executable/cases/feature/fingerFeatures.ts` stages a stock pen already held at its `grip` in the right hand of an average performer. It plays `regrasp` with a 90° twist about the grip over 0.6 s, and requires the right hand's grip on the pen to stay open from the film's start to `regrasped`. It does not measure the pen's turn, so the twist itself is unmeasured. Only the in-hand custody through it is checked.
