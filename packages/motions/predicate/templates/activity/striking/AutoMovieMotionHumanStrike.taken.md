# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.taken

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes keeping a stopped blade on the parry that took it until the freeing action ends; the compiler solves the arm and carried blade contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeTaken, which declares the hold for each answer to whether the anchored parry wields a blade, with a literal share of that blade as a target, effector shares and the until clock; the compiler reads the parry and resolves its blade's point, without the template reading the parry or computing blade position.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.taken: Composes keeping a stopped blade on the parry that took it until the freeing action ends; the compiler solves the arm and carried blade contact. The feature case `weapon-strike-taken` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` thrusts a sword declared `parried` and `taken` at the sternum of a partner 1.6 m ahead, who parries it with its own sword against the anchor `thrust`, then keeps the blade on that parry; it requires the thrust's `stroke`, the parry's `stroke` and the taken blade's `end` in that order and the right hand still gripping the sword at the taken `stroke`. The case `weapon-strike-taken-unplaced` requires a taken blade against a parry anchor `parry` that no action placed to be refused on `against` with that anchor.
