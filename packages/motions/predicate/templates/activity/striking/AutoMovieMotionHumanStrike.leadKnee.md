# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead-knee drive through the knee template with its row preset; the compiler solves the leg path, trunk lean and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.leadKnee.params leg lead preset over the authored params and forwards to playKnee, computing no knee trajectory.
