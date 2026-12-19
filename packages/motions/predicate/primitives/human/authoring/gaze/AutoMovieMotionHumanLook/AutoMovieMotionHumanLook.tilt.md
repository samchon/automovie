# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.tilt

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartLookTilt declaration { type: "lookTilt", props } for the authored head roll and interval; the Motion compiler performs the tilt.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.tilt returns its literal lookTilt operation without calling any helper or evaluating pose or timing; all computation stays with the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLook.tilt declares: Returns the IAutoMovieMotionHumanPartLookTilt declaration { type: "lookTilt", props } for the authored head roll and interval; the Motion compiler performs the tilt. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
