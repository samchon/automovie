# src/templates/locomotion/walking/AutoMovieMotionHumanJumping.ts#AutoMovieMotionHumanJumping.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It plays the one jump of the package, `jumpPlay`: a `Flight.takeoff` from the stated foot, a `Flight.arc` or a `Flight.rotate` on the same course and a `Flight.land` on both feet.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The mark, the launch foot, the apex, the push, the turns with their shape, the surface, the recovery and the manner are parameters. The template only gives the sign of the somersault from its stated way; the compiler works out the launch and the time in the air.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Every `jump-*` case asks for the order of its events, for the free foot off the floor before the last push ends, for both feet off it and the root at the stated height at `apex`, for the hips over the mark at `settled` and for a standing end. Two leave from either foot. One lands on a box with both feet on it and stays as much higher. Five count one turn head over heels each way and one about the long axis, and ask which way each sets off. The test beside the aerial templates reads the turn and the landing of a rightward salto. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
