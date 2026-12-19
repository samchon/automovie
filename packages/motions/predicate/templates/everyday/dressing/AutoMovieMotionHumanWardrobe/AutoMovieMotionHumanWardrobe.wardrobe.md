# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.wardrobe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared staged-zip action from src/internal/wardrobe/wardrobeZip.ts#wardrobeZip for the garment, free hand and zip row, composing reach, grip, pull and release declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.wardrobe calls wardrobeZip, which emits the authored zip pull phases, contact and custody declarations from parameters and articulation data; the Motion compiler solves the hand and slider path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two public SDK tests in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` exercise `AutoMovieMotionHumanWardrobe.wardrobe`: `wardrobe drives the zip both ways and refuses an occupied or undeclared hand` drives a staged articulated slider from 0.05 open to 0 and close to 0.12, checking wardrobe family and strokeEnd decision, zipHeld/strokeEnd/drive/driven/relax cues, the travel curve endpoints and the working hand grip claim; `wardrobe refuses an occupied hand, a supporting hand and an undeclared zip` first verifies that a prop without the zip affordance is refused as a mechanism.travel affordance, and currently stops there on the supporting-hand check because the compiler admits a bearing right hand instead of refusing on side.
