# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.surfaceInPlace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs an in-place surface bout through aquaticSwim, passing the authored water, cycles and stroke kind as a surface swim operation and returning the prepared bout.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

surfaceInPlace only renames the authored kind field to stroke beside the remaining bout params and calls aquaticSwim, which builds the swim declaration and binds it to its module-constant AutoMovieMotionCompiler.human composition; the compiler resolves the stroke technique, rhythm and immersed body.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanAquatic.surfaceInPlace declares: Runs an in-place surface bout through aquaticSwim, passing the authored water, cycles and stroke kind as a surface swim operation and returning the prepared bout. The public SDK feature cases in packages/motions/src/executable/cases/feature/swimFeatures.ts ("swim") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
