# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressGlasses

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared glasses-wearing action from src/internal/wardrobe/wardrobeHeadwear.ts#wardrobeHeadwear with item "glasses", composing the authored approach, stroke, steadying and wear declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.dressGlasses forwards the glasses occurrence to wardrobeHeadwear, which emits only declaration data and goal phases; the Motion compiler solves the bridge placement and finger clearances.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `dressHat and dressGlasses transfer a held prop to the head at stroke` in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` drives `AutoMovieMotionHumanWardrobe.dressGlasses` with left-held spectacles staged by the left hand, verifying the dress family and stroke decision, ready/strokeStart/stroke/relax ordering, the left carrying grip ending at stroke, the single noseBridge wear starting at stroke, stand and walk cuts at relax, and an unheld prop refused as participant.
