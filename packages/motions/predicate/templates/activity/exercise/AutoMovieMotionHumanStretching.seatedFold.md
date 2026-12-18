# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.seatedFold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Folds from the long sit through floorFold, which declares an AutoMovieMotionHumanBase.support body with seated seat and heel contacts, folded posture keys and enter, reached and release phases before returning the prepared fold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorFold builds the folded body shape from the authored bend angles, writes literal support contacts, keys and phase lengths and compiles through performLayered with prepareBuiltinMotion; the compiler solves the seated fold and heel contact.
