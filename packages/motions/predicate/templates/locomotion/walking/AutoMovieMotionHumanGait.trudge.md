# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.trudge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates to walk after merging the authored route with the HUMAN_GAIT_TRUDGE row, returning the prepared walk composition.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

trudge only selects the literal HUMAN_GAIT_TRUDGE data for stride and arm swing and forwards the context to walk; all route targets, timing and pose resolution happen in declareWalk, performTravel and the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGait.trudge declares: Delegates to walk after merging the authored route with the HUMAN_GAIT_TRUDGE row, returning the prepared walk composition. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
