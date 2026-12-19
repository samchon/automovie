# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.follow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls approach with the authored pursuit context merged with HUMAN_GAIT_FOLLOW, returning the prepared following walk.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

follow only overlays the fixed HUMAN_GAIT_FOLLOW pursuit data on the context and delegates to approach, leaving target, gap and path declarations to Step.approach and compilation to performTravel.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGait.follow declares: Calls approach with the authored pursuit context merged with HUMAN_GAIT_FOLLOW, returning the prepared following walk. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
