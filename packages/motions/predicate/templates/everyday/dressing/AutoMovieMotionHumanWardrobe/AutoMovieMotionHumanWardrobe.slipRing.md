# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.slipRing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared ring-slide action from src/internal/apparel/slipRing.ts#slipRing for the dresser, ring and partner's presented hand, composing brace, approach, slide and wear declarations; the Motion compiler solves the finger path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.slipRing calls prepareSlipRing, which emits the authored phase lengths, brace contact, ring reach stages and custody transfer as declarations; no ring trajectory or clearance is computed locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanWardrobe.slipRing declares: Returns the prepared ring-slide action from src/internal/apparel/slipRing.ts#slipRing for the dresser, ring and partner's presented hand, composing brace, approach, slide and wear declarations; the Motion compiler solves the finger path. The public SDK feature cases in packages/motions/src/executable/cases/feature/ringFeatures.ts ("dress-slip-ring", "present", "slip") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
