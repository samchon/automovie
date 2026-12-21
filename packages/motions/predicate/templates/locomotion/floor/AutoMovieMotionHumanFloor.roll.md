# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.roll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bind roll to a tuck and four authored phases.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards direction, tuck and the cue labels "start", "tucked", "rolled" and "risen" to AutoMovieMotionHumanBase.roll across the four authored phases crouch, tucked (invert), over (land) and rolled (rise), binding names.end to "risen". Computes no inversion kinematics, ground-contact arcs or angular momentum.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` ("both transverse turns pass over the back before returning to the feet"). The test invokes `roll` directly with `direction: "forward"` and verifies the compiled action emits `tucked < over < rolled < risen` in order.
