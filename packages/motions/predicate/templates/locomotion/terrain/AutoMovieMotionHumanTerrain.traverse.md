# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.traverse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs authored terrain footfalls through performTraverse, which declares step phases, a settling arrived phase and one AutoMovieMotionHumanBase.footwork operation before returning the prepared traversal.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

performTraverse maps authored step names and times to literal phase and footfall declarations, marks forefoot for alternating non-slide steps, and binds them to its module-constant AutoMovieMotionCompiler.human composition; the compiler solves contact frames and swing trajectories without any hidden calculation in the helper.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.traverse declares: Runs authored terrain footfalls through performTraverse, which declares step phases, a settling arrived phase and one AutoMovieMotionHumanBase.footwork operation before returning the prepared traversal. The public SDK feature cases in packages/motions/src/executable/cases/feature/terrainFeatures.ts ("mediumWalk", "climbStairs", "traverse") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
