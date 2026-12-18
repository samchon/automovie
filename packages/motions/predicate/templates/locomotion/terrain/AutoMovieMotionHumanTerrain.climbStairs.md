# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.climbStairs

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Climbs a flight through performStairClimb, which declares an AutoMovieMotionHumanStep.climb operation ending at arrived with climb and arrived phase lengths from Step.climbing and returns the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

performStairClimb wraps the authored flight fields into the Step.climb primitive, derives yields from the rail hand and compiles through prepareBuiltinMotion with defineHumanCuts; no stair contact, step height or timing is computed in the template.
