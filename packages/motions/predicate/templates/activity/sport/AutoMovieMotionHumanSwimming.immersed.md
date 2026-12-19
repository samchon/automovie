# src/templates/activity/sport/AutoMovieMotionHumanSwimming.ts#AutoMovieMotionHumanSwimming.immersed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs an immersed action through swimmingImmersed, declaring a single immersed phase referencing an AutoMovieMotionHumanWater.immersed operation with authored water, speed and stroke for the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

swimmingImmersed maps authored water, speed and stroke into the Water.immersed primitive, binds them to its module-constant AutoMovieMotionCompiler.human composition, whose one phase is fixed to the duration parameter; the compiler computes buoyancy, glide, stroke and stopping motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSwimming.immersed declares: Runs an immersed action through swimmingImmersed, declaring a single immersed phase referencing an AutoMovieMotionHumanWater.immersed operation with authored water, speed and stroke for the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/swimFeatures.ts ("swim") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
