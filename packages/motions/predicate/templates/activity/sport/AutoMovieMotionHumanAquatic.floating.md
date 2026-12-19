# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.floating

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Floats on the back through aquaticSwim with the authored water and cycles over the fixed float stroke, returning the prepared bout.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floating passes the authored params with the literal float stroke to aquaticSwim, which creates the surface phase and binds it to its module-constant AutoMovieMotionCompiler.human composition; the compiler resolves the passive floating pose and buoyancy.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanAquatic.floating declares: Floats on the back through aquaticSwim with the authored water and cycles over the fixed float stroke, returning the prepared bout. The public SDK feature cases in packages/motions/src/executable/cases/feature/swimFeatures.ts ("swim") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
