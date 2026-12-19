# src/templates/activity/sport/AutoMovieMotionHumanSwimming.ts#AutoMovieMotionHumanSwimming.butterfly

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a butterfly bout through aquaticSwim with the authored water and cycles over the fixed butterfly stroke, returning the prepared bout.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

butterfly passes the authored water and cycle count with the literal butterfly stroke to aquaticSwim, which declares the surface phase and binds it to its module-constant AutoMovieMotionCompiler.human composition; the compiler resolves the arm and kick cycles and their cited cadence.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSwimming.butterfly declares: Runs a butterfly bout through aquaticSwim with the authored water and cycles over the fixed butterfly stroke, returning the prepared bout. The public SDK feature cases in packages/motions/src/executable/cases/feature/swimFeatures.ts ("swim") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
