# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.horizontalElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear horizontal elbow strike through the close-strike template with its row preset; the compiler solves the bent-arm swing and trunk turn.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.horizontalElbow.params horizontalElbow rear preset onto the authored params and forwards to playCloseStrike, without computing elbow motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.horizontalElbow` keeps its promise: Composes the rear horizontal elbow strike through the close-strike template with its row preset; the compiler solves the bent-arm swing and trunk turn. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
