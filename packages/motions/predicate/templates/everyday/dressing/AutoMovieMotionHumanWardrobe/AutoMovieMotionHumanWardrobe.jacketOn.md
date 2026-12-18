# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.jacketOn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared jacket-seating action from src/internal/wardrobe/wardrobeJacketOn.ts#wardrobeJacketOn for a staged held open-front jacket, composing its phases, grips, reaches and wear custody for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.jacketOn delegates to wardrobeJacketOn, whose helper declarations name the jacket's wear, grips and timing from parameters and garment data; the Motion compiler solves the reach and jacket fit.
