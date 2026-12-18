# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.armWrestle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `one` and `other` as the two seated `armWrestleRole` performers, assigning winner or loser from the author's choice and passing the shared table, surface, timing, sway, pin and pads.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialArmWrestle.ts#humanSocialArmWrestle`, which constructs literal role action parameters from the authored fields; it computes no bout time or pose, leaving the Motion compiler to prepare the roles.
