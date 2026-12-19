# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared accessory-placement action from src/internal/apparel/dressPartner.ts#dressPartner for a held accessory placed on a recipient region, composing reach, grip and wear custody declarations; the Motion compiler solves the fit.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.dressPartner calls prepareDressPartner, which builds placement and custody declarations from the authored recipient, accessory and hold without computing contact geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanWardrobe.dressPartner` carries a held wearable to a partner's named region and transfers it to wear at `stroke` before relaxing the dressing hand, refusing an unheld prop; its test `dressPartner, bindPartner and coatPartner reach the partner region and transfer on their cue` in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` uses a held finger ring to verify stroke before relax, recorded ring wear, the right-hand grip before transfer, and the affordance refusal for an unheld ring.
