# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.legSweep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the lead sole sweep through the foot-strike template with its row preset; the compiler solves the low arc, support and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.legSweep.params sweep lead preset onto the authored params and forwards to playFootStrike, computing no sweep path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.legSweep: Composes the lead sole sweep through the foot-strike template with its row preset; the compiler solves the low arc, support and recovery. The feature case `strike-row-legSweep` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` sweeps the right heel of a partner 0.55 m ahead and requires `launch`, `impact` and `recovered` in that order and the left sole on that heel at `impact`.
