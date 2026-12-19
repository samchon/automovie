# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearUppercut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-hand uppercut through the punch template with its authored row preset; the compiler solves the rear rising strike and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.rearUppercut.params preset over the authored params and calls playPunch, deriving no uppercut path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.rearUppercut` keeps its promise: Composes the rear-hand uppercut through the punch template with its authored row preset; the compiler solves the rear rising strike and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
