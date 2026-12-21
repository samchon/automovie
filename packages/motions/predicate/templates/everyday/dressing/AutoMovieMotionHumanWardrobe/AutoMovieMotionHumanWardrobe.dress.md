# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dress

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Place the selected headwear with a simultaneous steadying reach by the other hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanWardrobe.dress` delegates to `headwear('dress', p)`, mapping `item` to `crown`/`temple` or `noseBridge`/`ear` sites inside `Custody.place` and `Reach.arm` operands without computing headwear placement or arm paths locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Feature cases in `packages/motions/src/executable/cases/feature/dressFeatures.ts` call `AutoMovieMotionHumanWardrobe.dress` across headwear items, verifying wear-socket seating at `stroke`, steadying hand contact through `hold` and `stand`/`walk` interruption at `relax`.