# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.coatPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared coat-holding and partner-dressing action from src/internal/apparel/coatPartner.ts#coatPartner for the jacket, dressing hand, partner and hold, composing reach, grip and custody declarations; the Motion compiler solves the placement.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.coatPartner delegates to prepareCoatPartner, whose helpers emit phases, goals, contacts and wear transfer declarations from authored parameters and garment data; no solver runs in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWardrobe.coatPartner declares: Returns the prepared coat-holding and partner-dressing action from src/internal/apparel/coatPartner.ts#coatPartner for the jacket, dressing hand, partner and hold, composing reach, grip and custody declarations; the Motion compiler solves the placement. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
