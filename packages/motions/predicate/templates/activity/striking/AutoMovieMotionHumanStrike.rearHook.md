# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearHook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear-hand hook through the punch template with its authored row preset; the compiler solves the rear-arm swing, trunk turn and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.rearHook.params preset onto the authored params and forwards to playPunch, without computing the hook path.
