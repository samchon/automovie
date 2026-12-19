# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.wardrobe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared staged-zip action from src/internal/wardrobe/wardrobeZip.ts#wardrobeZip for the garment, free hand and zip row, composing reach, grip, pull and release declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.wardrobe calls wardrobeZip, which emits the authored zip pull phases, contact and custody declarations from parameters and articulation data; the Motion compiler solves the hand and slider path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanWardrobe.wardrobe` drives a staged articulated zip slider to its open or closed stop with a free hand, gripping at `zipHeld`, driving to the stop by `strokeEnd`, and relaxing at `relax` while an undeclared zip is refused; its test `wardrobe drives the zip both ways and refuses an occupied or undeclared hand` in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` verifies family and strokeEnd decision, cue order, travel curve endpoints 0 and 0.12, and the working-hand grip claim, while `wardrobe refuses an occupied hand, a supporting hand and an undeclared zip` verifies the mechanism.travel refusal for an undeclared zip and records the compiler accepting a bearing supporting right hand instead of the expected side refusal.
