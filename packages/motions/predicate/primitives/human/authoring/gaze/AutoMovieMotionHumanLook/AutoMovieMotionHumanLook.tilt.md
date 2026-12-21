# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.tilt

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartLookTilt declaration { type: "lookTilt", props } for the authored head roll and interval; the Motion compiler performs the tilt.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.tilt returns its literal lookTilt operation without calling any helper or evaluating pose or timing; all computation stays with the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"aim and tilt bind head targeting and roll declarations on the compiler program"` in `packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.test.ts` verifies `AutoMovieMotionHumanLook.tilt` builds its declaration and admits it through `AutoMovieCompiler.motion.program`.
