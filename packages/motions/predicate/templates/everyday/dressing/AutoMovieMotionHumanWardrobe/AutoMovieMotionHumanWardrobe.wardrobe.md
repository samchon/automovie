# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.wardrobe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared staged-zip action from src/internal/wardrobe/wardrobeZip.ts#wardrobeZip for the garment, free hand and zip row, composing reach, grip, pull and release declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.wardrobe calls wardrobeZip, which emits the authored zip pull phases, contact and custody declarations from parameters and articulation data; the Motion compiler solves the hand and slider path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanWardrobe.wardrobe` drives a staged articulated zip slider to its open or closed stop with a free hand, gripping at `zipHeld`, driving to the stop by `strokeEnd`, and relaxing at `relax` while an undeclared zip is refused; its test `wardrobe drives the zip both ways and refuses an occupied or undeclared hand` in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` verifies family and decisive `strokeEnd`, `zipHeld`/`strokeEnd`/`relax` ordering, `drive`/`driven` alignment, a jacket zip drive curve from 0.05 at grip to 0 on `openZip` and 0.12 on `closeZip`, and the working-hand grip claim, while `wardrobe refuses an occupied hand, a supporting hand and an undeclared zip` verifies an undeclared zip refused on `affordance` path `mechanism.travel` and a supporting bearing hand or occupied right hand refused on `affordance` path `side`.
