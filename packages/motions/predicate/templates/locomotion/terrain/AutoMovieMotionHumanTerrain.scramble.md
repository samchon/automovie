# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.scramble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs the scramble stance sequence through performStances with the authored ledge context and the stances from HUMAN_SUPPORT_SCRAMBLE, returning the prepared climb.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

scramble inserts the cited HUMAN_SUPPORT_SCRAMBLE stance data into params and delegates to performStances, which only wraps Base.support and binds it to its module-constant AutoMovieMotionCompiler.human composition; no ledge reach or stance fit is computed here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.scramble declares: Runs the scramble stance sequence through performStances with the authored ledge context and the stances from HUMAN_SUPPORT_SCRAMBLE, returning the prepared climb. The public SDK feature cases in packages/motions/src/executable/cases/feature/climbFeatures.ts ("climb-ledge-hang", "hang", "climb-scramble-ledge") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
