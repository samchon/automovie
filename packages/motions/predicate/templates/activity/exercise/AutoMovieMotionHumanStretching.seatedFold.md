# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.seatedFold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Folds from the long sit through floorFold, which declares an AutoMovieMotionHumanBase.support body with seated seat and heel contacts, folded posture keys and enter, reached and release phases before returning the prepared fold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorFold builds the folded body shape from the authored bend angles, writes literal support contacts, keys and phase lengths and binds them through performLayered to one of its module-constant compiled compositions; the compiler solves the seated fold and heel contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStretching.seatedFold declares: Folds from the long sit through floorFold, which declares an AutoMovieMotionHumanBase.support body with seated seat and heel contacts, folded posture keys and enter, reached and release phases before returning the prepared fold. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorStretchFeatures.ts ("sit", "floor-stretch-seated-fold", "fold") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
