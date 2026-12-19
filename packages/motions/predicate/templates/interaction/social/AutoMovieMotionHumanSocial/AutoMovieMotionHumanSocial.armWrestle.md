# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.armWrestle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `one` and `other` as the two seated `armWrestleRole` performers, assigning winner or loser from the author's choice and passing the shared table, surface, timing, sway, pin and pads.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialArmWrestle.ts#humanSocialArmWrestle`, which constructs literal role action parameters from the authored fields; it computes no bout time or pose, leaving the Motion compiler to prepare the roles.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.armWrestle: Motion template. It returns a mutual record casting `one` and `other` as the two seated `armWrestleRole` performers, assigning winner or loser from the author's choice and passing the shared table, surface, timing, sway, pin and pads. The feature cases `social-arm-wrestle-one-wins` and `social-arm-wrestle-other-wins` in `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` seat `a` and `b` on dining chairs across a dining table, cast both roles through the record with the authored table point, surface, sway, pin, timing and winner, and play each role's `armWrestleRole` with `AutoMovieMotionHumanChain.together`. Each requires `a`'s `set`, `go`, `turn`, `pin` and `relax` in that order, the authored struggle, press and hold seconds between `go`, `turn`, `pin` and `relax`, and both right palms to meet flat within the shared tolerances at `set`. Neither case reads which hand is pressed down.
