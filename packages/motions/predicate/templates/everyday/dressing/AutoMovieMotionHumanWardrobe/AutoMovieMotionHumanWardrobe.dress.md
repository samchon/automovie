# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared hat or glasses wearing action from src/internal/wardrobe/wardrobeHeadwear.ts#wardrobeHeadwear for the authored item, held prop, hand and manner, composing headwear declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.dress forwards to wardrobeHeadwear with context.params.item, which emits the wear reach, contacts and phases as declarations; no fit or clearance is computed in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWardrobe.dress declares: Returns the prepared hat or glasses wearing action from src/internal/wardrobe/wardrobeHeadwear.ts#wardrobeHeadwear for the authored item, held prop, hand and manner, composing headwear declarations for the Motion compiler. The public SDK feature cases in packages/motions/src/executable/cases/feature/dressFeatures.ts ("dress-tip-hat", "pickUp", "dress"); packages/motions/src/executable/cases/feature/helmetFeatures.ts ("helmet-put-on", "helmet") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
