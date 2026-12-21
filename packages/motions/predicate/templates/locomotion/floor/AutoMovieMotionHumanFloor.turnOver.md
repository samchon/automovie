# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.turnOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use lieDown to follow the chosen side to the final posture.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds a one- or two-stage floor route, inserting "lateralLeft" or "lateralRight" from props.via before "prone" or "supine" or targeting a lateral side directly, and delegates to descend. Computes no roll torque, shoulder clearance or surface contact transitions.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` (`"a turn via the left side and a longitudinal half turn follow a prone entry"`). The test prepares `turnOver` (`via: "left"`, `to: "supine"`) after a prone entry through `AutoMovieCompiler.motion.prepare` and verifies `lateralLeft` precedes `supine`.
