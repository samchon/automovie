# src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.regrasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a `custodyRegrip` operand carrying the chosen in-hand move—twist, shift, roll, stow or pass—over the authored duration, decisive at `regrasped`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/finger-acts/fingerActsRegrasp.ts#fingerActsRegrasp`, which only constructs the literal regrip operand and binds it to the precompiled `REGRASP` template. The Motion compiler solves the hand, prop and digit motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFingerActs.regrasp` keeps its promise: Motion template. It composes a `custodyRegrip` operand carrying the chosen in-hand move—twist, shift, roll, stow or pass—over the authored duration, decisive at `regrasped`. The SDK test coverage in `packages/motions/src/executable/cases/feature/fingerFeatures.ts` (finger-regrasp-twist) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
