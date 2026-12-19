# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.mediumWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a medium-aware level walk through performMediumWalk, which orders the authored via points before the destination inside a walk-mode Step.prepareLocomote operation and returns the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

performMediumWalk only maps authored to and via points into a path array, selects the walk clock and settled arrived name, and binds them to its module-constant AutoMovieMotionCompiler.human composition with MEDIUM_WALK_CUTS and TRAVERSE_YIELDS; the compiler computes pace, posture and terrain contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.mediumWalk declares: Runs a medium-aware level walk through performMediumWalk, which orders the authored via points before the destination inside a walk-mode Step.prepareLocomote operation and returns the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/terrainFeatures.ts ("mediumWalk", "climbStairs", "traverse") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
