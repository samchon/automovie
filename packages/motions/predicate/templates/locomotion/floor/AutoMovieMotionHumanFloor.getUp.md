# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.getUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use getUp to bind authored stances to arrival cues.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Maps each entry in props.route into a timed phase and an AutoMovieMotionHumanBase.getUp rise stage, renaming the final "stood" cue to "standing" and binding names.end to "standing". Computes no center-of-mass rise curves, foot-plant timestamps or joint torques.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts`. The test checks the sit and squat order and the change in pelvis height. This SDK case is unverified.
