# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.placeOverHead

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared neck-loop placement from src/internal/wardrobe/wardrobePlaceOverHead.ts#wardrobePlaceOverHead for a dresser, held loop and recipient, composing reach, pass-over and custody declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.placeOverHead calls wardrobePlaceOverHead, which constructs phase, target and custody declarations from authored fields; any ring-over-head clearance and fit are computed by the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWardrobe.placeOverHead declares: Returns the prepared neck-loop placement from src/internal/wardrobe/wardrobePlaceOverHead.ts#wardrobePlaceOverHead for a dresser, held loop and recipient, composing reach, pass-over and custody declarations for the Motion compiler. The public SDK feature cases in packages/motions/src/executable/cases/feature/medalFeatures.ts ("medal-over-head", "bow", "award") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
