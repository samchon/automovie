# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.swing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs apparatus swinging through apparatusSwing, which composes the authored entered grips into AutoMovieMotionHumanBase.swing on a parameter-clock swing phase and returns the prepared swing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusSwing maps grip sides and targets to grip holds, passes the authored amplitude into the Base.swing primitive and compiles through prepareBuiltinMotion with a grip-keeping cut; the compiler computes the pendular motion and contacts.
