# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.wardrobe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared staged-zip action from src/internal/wardrobe/wardrobeZip.ts#wardrobeZip for the garment, free hand and zip row, composing reach, grip, pull and release declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.wardrobe calls wardrobeZip, which emits the authored zip pull phases, contact and custody declarations from parameters and articulation data; the Motion compiler solves the hand and slider path.
