# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.hangingKneeRaise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a hanging knee-raise set through overhead and barSet on the authored bar with a fixed grip width, knee-raise repetition and mount or drop behavior, returning the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

hangingKneeRaise passes the cited BAR_POSES hang and hangKnees postures to the local knees row and delegates offset grips, phase declarations and compilation to overhead and barSet; no knee angle, bar position or hang pose is computed here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanBar.hangingKneeRaise declares: Runs a hanging knee-raise set through overhead and barSet on the authored bar with a fixed grip width, knee-raise repetition and mount or drop behavior, returning the prepared set. The public SDK feature cases in packages/motions/src/executable/cases/feature/barFeatures.ts ("pullUp", "bar-hanging-knee-raise", "hangingKneeRaise") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
