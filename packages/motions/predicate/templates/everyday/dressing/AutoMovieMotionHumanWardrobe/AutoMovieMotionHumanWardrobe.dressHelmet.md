# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressHelmet

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared helmet lift and seat from src/internal/wardrobe/wardrobeDressHelmet.ts#wardrobeDressHelmet for the helmet and authored lift, lower, seat and recover seconds, composing lift, two-hand support and custody declarations.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.dressHelmet delegates to wardrobeDressHelmet, which emits the authored phase durations and reach, grip and wear declarations; the Motion compiler solves the clearance and placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWardrobe.dressHelmet declares: Returns the prepared helmet lift and seat from src/internal/wardrobe/wardrobeDressHelmet.ts#wardrobeDressHelmet for the helmet and authored lift, lower, seat and recover seconds, composing lift, two-hand support and custody declarations. The public SDK feature cases in packages/motions/src/executable/cases/feature/helmetFeatures.ts ("helmet-put-on", "helmet") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
