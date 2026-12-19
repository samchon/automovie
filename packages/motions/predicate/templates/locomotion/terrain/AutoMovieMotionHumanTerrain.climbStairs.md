# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.climbStairs

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Climbs a flight through performStairClimb, which declares an AutoMovieMotionHumanStep.climb operation ending at arrived with climb and arrived phase lengths from Step.climbing and returns the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

performStairClimb wraps the authored flight fields into the Step.climb primitive, derives yields from the rail hand and binds them to its module-constant AutoMovieMotionCompiler.human composition with defineHumanCuts; no stair contact, step height or timing is computed in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.climbStairs declares: Climbs a flight through performStairClimb, which declares an AutoMovieMotionHumanStep.climb operation ending at arrived with climb and arrived phase lengths from Step.climbing and returns the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/terrainFeatures.ts ("mediumWalk", "climbStairs", "traverse") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
