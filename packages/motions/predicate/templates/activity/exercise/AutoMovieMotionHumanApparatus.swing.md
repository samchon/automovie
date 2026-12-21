# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.swing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs apparatus swinging through apparatusSwing, which composes the authored entered grips into AutoMovieMotionHumanBase.swing on a parameter-clock swing phase and returns the prepared swing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusSwing maps grip sides and targets to grip holds, passes the authored amplitude into the Base.swing primitive and binds it to its human motion law declaration compiled by `compiler.motion.prepare` with a grip-keeping cut; the compiler computes the pendular motion and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanApparatus.swing` swings the body from its entered grips through successive bottoms of the arc at the authored amplitude. The cases `apparatus-swing-20` and `apparatus-swing-60` in `packages/motions/src/executable/cases/feature/apparatusFeatures.ts` swing 4 s from a hang on a gym bar and promise `bottom1` before `bottom2`, the hips leaving their entered place across the floor before the first bottom, both hands gripping the bar from the film's start to its end and a hanging base at the end.
