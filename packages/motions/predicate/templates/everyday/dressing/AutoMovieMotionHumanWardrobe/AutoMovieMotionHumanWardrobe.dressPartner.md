# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressPartner

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared accessory-placement action from src/internal/apparel/dressPartner.ts#dressPartner for a held accessory placed on a recipient region, composing reach, grip and wear custody declarations; the Motion compiler solves the fit.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.dressPartner calls prepareDressPartner, which builds placement and custody declarations from the authored recipient, accessory and hold without computing contact geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWardrobe.dressPartner declares: Returns the prepared accessory-placement action from src/internal/apparel/dressPartner.ts#dressPartner for a held accessory placed on a recipient region, composing reach, grip and wear custody declarations; the Motion compiler solves the fit. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
