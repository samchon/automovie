# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.coatPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared coat-holding and partner-dressing action from src/internal/apparel/coatPartner.ts#coatPartner for the jacket, dressing hand, partner and hold, composing reach, grip and custody declarations; the Motion compiler solves the placement.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.coatPartner delegates to prepareCoatPartner, whose helpers emit phases, goals, contacts and wear transfer declarations from authored parameters and garment data; no solver runs in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanWardrobe.coatPartner` carries a held open-front jacket to a partner's collar, holds it ready for the sleeves, transfers wear at `jacketWorn`, recovers to `relax`, and refuses an unheld jacket; its test `dressPartner, bindPartner and coatPartner reach the partner region and transfer on their cue` in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` stages the jacket by its back collar and verifies decisive `jacketWorn`, `collarReady`/`jacketWorn`/`relax` ordering, jacket wear starting at the worn cue, and the unheld-jacket affordance refusal.
