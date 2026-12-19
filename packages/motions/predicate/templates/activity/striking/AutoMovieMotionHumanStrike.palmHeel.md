# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.palmHeel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear palm-heel drive through the punch template with its row preset; the compiler solves the palm strike path and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.palmHeel.params palmHeel rear preset over the authored params and forwards to playPunch, deriving no strike motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.palmHeel` keeps its promise: Composes the rear palm-heel drive through the punch template with its row preset; the compiler solves the palm strike path and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
