# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressHat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared hat-wearing action from src/internal/wardrobe/wardrobeHeadwear.ts#wardrobeHeadwear with item "hat" for the held hat, hand and manner, composing headwear declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.dressHat calls wardrobeHeadwear with the hat kind, which builds the wear reach, contacts and phase declarations from authored parameters; no head or hat fit is solved in the template.
