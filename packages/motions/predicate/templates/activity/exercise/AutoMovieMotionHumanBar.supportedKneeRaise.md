# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.supportedKneeRaise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a supported knee-raise set through parallel and barSet on the authored bars with the authored repetition row and mount or drop behavior, returning the prepared set.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

supportedKneeRaise builds only the knee-raise repetition from cited BAR_POSES support and supportKnees data and hands palm contacts, phase declarations and compilation to parallel, barSet and performLayered; no leg lift or support posture is computed in this template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanBar.supportedKneeRaise declares: Runs a supported knee-raise set through parallel and barSet on the authored bars with the authored repetition row and mount or drop behavior, returning the prepared set. The public SDK feature cases in packages/motions/src/executable/cases/feature/barFeatures.ts ("pullUp", "bar-hanging-knee-raise", "hangingKneeRaise") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
