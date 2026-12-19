# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.slideOff

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs the slide-off stance sequence through performStances with HUMAN_SUPPORT_SLIDE_OFF stances and a standing ending, returning the prepared descent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

slideOff supplies the cited stance and ending data to performStances, which declares the support operation and binds it to its module-constant AutoMovieMotionCompiler.human composition; the compiler resolves the edge contact, leg lowering and standing recovery.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.slideOff declares: Runs the slide-off stance sequence through performStances with HUMAN_SUPPORT_SLIDE_OFF stances and a standing ending, returning the prepared descent. The public SDK feature cases in packages/motions/src/executable/cases/feature/climbFeatures.ts ("climb-ledge-hang", "hang", "climb-scramble-ledge") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
