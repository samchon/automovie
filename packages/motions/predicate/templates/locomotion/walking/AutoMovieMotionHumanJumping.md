# src/templates/locomotion/walking/AutoMovieMotionHumanJumping.ts#AutoMovieMotionHumanJumping.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Flight.takeoff` from one foot, a `Flight.arc` or a `Flight.rotate` on the same course and a `Flight.land` on both feet.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The mark, the launch foot, the apex, the push, the turns with their shape, the surface, the recovery and the manner are parameters. The template only gives the sign of the somersault from its stated way; the compiler works out the launch and the time in the air.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `jump-forward` asks for both feet off the floor at `apex` and for the hips over the mark at `settled`. The turns are asked only by the test beside the aerial templates, for a rightward salto from the left foot.
