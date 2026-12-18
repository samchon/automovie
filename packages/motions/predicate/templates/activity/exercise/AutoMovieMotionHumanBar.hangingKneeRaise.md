# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.hangingKneeRaise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a hanging knee-raise set through overhead and barSet on the authored bar with a fixed grip width, knee-raise repetition and mount or drop behavior, returning the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

hangingKneeRaise passes the cited BAR_POSES hang and hangKnees postures to the local knees row and delegates offset grips, phase declarations and compilation to overhead and barSet; no knee angle, bar position or hang pose is computed here.
