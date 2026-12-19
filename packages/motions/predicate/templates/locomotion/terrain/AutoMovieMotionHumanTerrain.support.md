# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.support

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs ordered supported stances through performStances, which declares the AutoMovieMotionHumanBase.support operation on a support phase clock and returns the prepared sequence.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

performStances only wraps the authored stances in the Base.support primitive and a literal fixed phase length, then binds them to its module-constant AutoMovieMotionCompiler.human composition with SUPPORT_CUTS; no stance contact or transfer is calculated inside the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.support declares: Runs ordered supported stances through performStances, which declares the AutoMovieMotionHumanBase.support operation on a support phase clock and returns the prepared sequence. The public SDK feature cases in packages/motions/src/executable/cases/feature/climbFeatures.ts ("climb-ledge-hang", "hang", "climb-scramble-ledge"); packages/motions/src/executable/cases/feature/terrainFeatures.ts ("mediumWalk", "climbStairs", "traverse") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
