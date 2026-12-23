# src/models/weapons/AutoMovieArchetypeStageHolster.ts#AutoMovieArchetypeStageHolster.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A belt holster is a leather sleeve, open at the mouth and at the muzzle, on a hanger under its belt loop, with a socket for the pistol at the mouth. It has no retention strap or hood. A strap with a snap over the pistol's hammer adds what holds it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The maker's low, middle and high rides are the only catalogued values. They place the pistol's butt, as the maker states them, and the mouth lies below it by the author's `exposed`. Pouch, loop, wall and mass are measured by the author and never filled in. Constraints in `costume-fittings/drawHolster.ts` compare width and thickness with two walls; they leave once the compiler checks that parts at rest lie clear of one another.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

For each ride a test finds the mouth below the butt's height with the pouch hanging its depth below, meeting the loop's front. A named case repeats the low ride and follows the hanger to the pouch's lower end. Missing sizes and walls that close the pouch are refused.

- satisfied: true
