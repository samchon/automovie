# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.armada

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the capoeira spinning rear hook through the foot-strike template with its row preset; the compiler solves the turn, heel arc and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.armada.params hook rear spin preset onto the authored params and forwards to playFootStrike, computing no spin path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.armada` keeps its promise: Composes the capoeira spinning rear hook through the foot-strike template with its row preset; the compiler solves the turn, heel arc and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
