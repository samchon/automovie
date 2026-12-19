# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadUppercut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-hand uppercut through the punch template with its authored row preset; the compiler solves the rising arm path and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.leadUppercut.params preset onto the authored params and forwards to playPunch, computing no uppercut motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.leadUppercut` keeps its promise: Composes the lead-hand uppercut through the punch template with its authored row preset; the compiler solves the rising arm path and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
