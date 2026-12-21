# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.seatedHold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A stationary seat and feet support a shared turn, hold and return for the trunk, head and gaze.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.seatedHold binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test `"seatedHold shares one turn and return across trunk, gaze and tilt and refuses a standing entry"` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts` exercises `seatedHold` through `AutoMovieCompiler.motion.program` and `motion.prepare`, verifying shared turn/return timing across trunk, gaze and tilt and refusal of a standing entry.
