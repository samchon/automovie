# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.swing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs apparatus swinging through apparatusSwing, which composes the authored entered grips into AutoMovieMotionHumanBase.swing on a parameter-clock swing phase and returns the prepared swing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusSwing maps grip sides and targets to grip holds, passes the authored amplitude into the Base.swing primitive and compiles through prepareBuiltinMotion with a grip-keeping cut; the compiler computes the pendular motion and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanApparatus.swing declares: Runs apparatus swinging through apparatusSwing, which composes the authored entered grips into AutoMovieMotionHumanBase.swing on a parameter-clock swing phase and returns the prepared swing. The public SDK feature cases in packages/motions/src/executable/cases/feature/apparatusFeatures.ts ("apparatus-hold-bar", "hold", "apparatus-ring-hang") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
