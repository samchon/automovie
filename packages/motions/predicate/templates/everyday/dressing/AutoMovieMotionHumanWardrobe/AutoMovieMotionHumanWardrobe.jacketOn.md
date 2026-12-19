# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.jacketOn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared jacket-seating action from src/internal/wardrobe/wardrobeJacketOn.ts#wardrobeJacketOn for a staged held open-front jacket, composing its phases, grips, reaches and wear custody for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.jacketOn delegates to wardrobeJacketOn, whose helper declarations name the jacket's wear, grips and timing from parameters and garment data; the Motion compiler solves the reach and jacket fit.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWardrobe.jacketOn declares: Returns the prepared jacket-seating action from src/internal/wardrobe/wardrobeJacketOn.ts#wardrobeJacketOn for a staged held open-front jacket, composing its phases, grips, reaches and wear custody for the Motion compiler. The public SDK feature cases in packages/motions/src/executable/cases/feature/jacketFeatures.ts ("handling-jacket-sleeves-in", "stand", "pickUp") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
