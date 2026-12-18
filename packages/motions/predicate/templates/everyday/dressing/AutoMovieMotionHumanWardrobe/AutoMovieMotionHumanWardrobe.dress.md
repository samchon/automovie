# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared hat or glasses wearing action from src/internal/wardrobe/wardrobeHeadwear.ts#wardrobeHeadwear for the authored item, held prop, hand and manner, composing headwear declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.dress forwards to wardrobeHeadwear with context.params.item, which emits the wear reach, contacts and phases as declarations; no fit or clearance is computed in the template.
