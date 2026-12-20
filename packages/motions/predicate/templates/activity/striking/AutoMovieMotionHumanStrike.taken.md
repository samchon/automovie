# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.taken

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Keep the stopped blade on the parrying blade until the freeing action ends.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Reach.arm names the held axis, point share and live target. The compiler resolves the grip and target frames.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-strike-taken` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` thrusts a sword declared `parried` and `taken` at the sternum of a partner 1.6 m ahead, who parries it with its own sword against the anchor `thrust`, then keeps the blade on that parry; it requires the thrust's `stroke`, the parry's `stroke` and the taken blade's `end` in that order and the right hand still gripping the sword at the taken `stroke`. The case `weapon-strike-taken-unplaced` requires a taken blade against a parry anchor `parry` that no action placed to be refused on `against` with that anchor.
