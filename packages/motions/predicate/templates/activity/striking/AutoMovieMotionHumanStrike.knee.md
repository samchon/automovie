# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.knee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the knee drive with trunk lean away, optional clinch neck hold and guard hold phases; the compiler solves the knee path, balance and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playKnee, which writes literal kick-delivery share phases, lean angle ten, telegraph and target outcome descriptors without computing the knee trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.knee` keeps its promise: Composes the knee drive with trunk lean away, optional clinch neck hold and guard hold phases; the compiler solves the knee path, balance and hold. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
