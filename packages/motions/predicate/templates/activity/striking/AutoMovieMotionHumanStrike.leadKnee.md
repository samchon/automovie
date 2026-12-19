# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.leadKnee.params leg lead preset over the authored params and forwards to playKnee, computing no knee trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.leadKnee` keeps its promise: Composes the lead-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and hold. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
