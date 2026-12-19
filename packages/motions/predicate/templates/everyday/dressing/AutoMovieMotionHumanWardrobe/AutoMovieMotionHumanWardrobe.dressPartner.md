# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared accessory-placement action from src/internal/apparel/dressPartner.ts#dressPartner for a held accessory placed on a recipient region, composing reach, grip and wear custody declarations; the Motion compiler solves the fit.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.dressPartner calls prepareDressPartner, which builds placement and custody declarations from the authored recipient, accessory and hold without computing contact geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `dressPartner, bindPartner and coatPartner reach the partner region and transfer on their cue` in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` drives `AutoMovieMotionHumanWardrobe.dressPartner` with a held finger ring reaching a partner hand region, checking stroke before relax, recorded ring wear, the right-hand grip before transfer, and an unheld ring refused as an affordance.
