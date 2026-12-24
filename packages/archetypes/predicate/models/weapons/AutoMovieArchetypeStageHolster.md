# src/models/weapons/AutoMovieArchetypeStageHolster.ts#AutoMovieArchetypeStageHolster.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A belt holster is a leather sleeve, open at the mouth and at the muzzle, on a hanger under its belt loop, with a socket for the pistol at the mouth. Its top is open, or on request has a strap over the pistol that swings off it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The maker's low, middle and high rides are the only catalogued values. They place the pistol's butt, as the maker states them, and the mouth lies below it by the author's `exposed`. Pouch, loop, wall and mass are measured by the author and never filled in; a strap's sizes are inputs with authored defaults. The compiler reports a wall that fills the pouch.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

For each ride a test finds the mouth below the butt's height with the pouch hanging its depth below, meeting the loop's front. A named case repeats the low ride and follows the hanger to the pouch's lower end, another swings a strap open, and walls that close the pouch are reported. The last two have not run in CI.

- satisfied: false
