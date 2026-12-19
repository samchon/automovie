# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.coatPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared coat-holding and partner-dressing action from src/internal/apparel/coatPartner.ts#coatPartner for the jacket, dressing hand, partner and hold, composing reach, grip and custody declarations; the Motion compiler solves the placement.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.coatPartner delegates to prepareCoatPartner, whose helpers emit phases, goals, contacts and wear transfer declarations from authored parameters and garment data; no solver runs in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `dressPartner, bindPartner and coatPartner reach the partner region and transfer on their cue` in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` stages a held open-front jacket by its back collar and drives `AutoMovieMotionHumanWardrobe.coatPartner` on a partner, verifying decisive jacketWorn, collarReady/jacketWorn/relax ordering, jacket wear starting at the worn cue, and an unheld jacket refused as an affordance.
