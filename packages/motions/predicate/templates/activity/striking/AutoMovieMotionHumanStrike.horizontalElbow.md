# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.horizontalElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear horizontal elbow strike through the close-strike template with its row preset; the compiler solves the bent-arm swing and trunk turn.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.horizontalElbow.params horizontalElbow rear preset onto the authored params and forwards to playCloseStrike, without computing elbow motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.horizontalElbow: Composes the rear horizontal elbow strike through the close-strike template with its row preset; the compiler solves the bent-arm swing and trunk turn. The feature case `strike-row-horizontalElbow` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws it at the chin of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order, the right elbow's point on the chin at `impact`, and that elbow folded past 120 degrees there.
