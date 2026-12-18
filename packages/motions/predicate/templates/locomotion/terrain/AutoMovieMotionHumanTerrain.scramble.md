# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.scramble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs the scramble stance sequence through performStances with the authored ledge context and the stances from HUMAN_SUPPORT_SCRAMBLE, returning the prepared climb.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

scramble inserts the cited HUMAN_SUPPORT_SCRAMBLE stance data into params and delegates to performStances, which only wraps Base.support and compiles through prepareBuiltinMotion; no ledge reach or stance fit is computed here.
