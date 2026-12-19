# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.hurdlerStretch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Folds toward one extended leg through floorFold, composing the hurdler posture keys, seated heel contact, bent-leg sole self-contact and enter, reached and release phases before returning the prepared stretch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorFold maps the authored extended side and bend angles into joint and self-contact declarations, selects the straight side foot heel and other-side sole segment, and compiles through performLayered; the compiler resolves the seated hurdler fold and foot placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStretching.hurdlerStretch declares: Folds toward one extended leg through floorFold, composing the hurdler posture keys, seated heel contact, bent-leg sole self-contact and enter, reached and release phases before returning the prepared stretch. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorStretchFeatures.ts ("sit", "floor-stretch-seated-fold", "fold") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
