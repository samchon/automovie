# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and neck hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.rearKnee.params leg rear preset onto the authored params and forwards to playKnee, deriving no knee motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.rearKnee` keeps its promise: Composes the rear-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and neck hold. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
