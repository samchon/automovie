# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.getUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use getUp to bind authored stances to arrival cues.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Maps each entry in props.route into a timed phase and an AutoMovieMotionHumanBase.getUp rise stage, renaming the final "stood" cue to "standing" and binding names.end to "standing". Computes no center-of-mass rise curves, foot-plant timestamps or joint torques.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` (`"a rise from the back crosses the seated stance and recovers standing height"`). The test prepares `lieDown` followed by `getUp` (`lead: "right"`, `sit -> squat -> stood`) through `AutoMovieCompiler.motion.prepare` and verifies `sit < squat`, standing height recovery above `settled`, root return to origin, and both foot plant spans from `sit` to `standing`.
