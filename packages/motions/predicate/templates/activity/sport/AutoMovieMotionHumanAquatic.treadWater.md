# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.treadWater

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Treads water through aquaticSwim with the authored water and cycles over the fixed treadWater stroke, returning the prepared bout.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

treadWater forwards the authored params with the literal treadWater stroke to aquaticSwim, which builds the surface phase and binds the swim declaration to its module-constant AutoMovieMotionCompiler.human composition; the compiler computes the upright treading motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanAquatic.treadWater declares: Treads water through aquaticSwim with the authored water and cycles over the fixed treadWater stroke, returning the prepared bout. The public SDK feature cases in packages/motions/src/executable/cases/feature/swimFeatures.ts ("swim") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
