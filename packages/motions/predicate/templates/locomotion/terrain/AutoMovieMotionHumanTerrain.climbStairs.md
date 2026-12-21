# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.climbStairs

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use a single stepClimb for both movement and settling.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanTerrain.climbStairs` passes `Step.climb({ ...params, end: 'arrived' })` to `play` with two operation-length phases split at `arrived`; riser geometry, step placement and ascent duration belong to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.test.ts checks both spans of the named stair operand at arrived and the forwarded `steps` timing and sole-margin inputs.

