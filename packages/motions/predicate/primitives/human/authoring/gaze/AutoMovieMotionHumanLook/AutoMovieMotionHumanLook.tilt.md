# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.tilt

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartLookTilt declaration { type: "lookTilt", props } for the authored head roll and interval; the Motion compiler performs the tilt.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.tilt returns its literal lookTilt operation without calling any helper or evaluating pose or timing; all computation stays with the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLook.tilt declares: Returns the IAutoMovieMotionHumanPartLookTilt declaration for authored head roll, yaw and shoulder direction, and the Motion compiler performs the tilt. The public SDK test packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.test.ts ("tilt rolls and turns the head toward the named shoulder and returns to rest") compiles left and right tilts, checks the signed neck-plus-head abduction totals equal the authored roll with opposite signs by shoulder, checks the yaw total, checks start and end joints return to rest, and checks a novice-to-elite roll range resolves to 4 degrees at skill p=0 and 18 degrees at p=1.
