# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.tiptoe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Forwards the walk action through performTravel with the declared tiptoe travel and walkCuts, returning the prepared travel result on its own clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

tiptoe builds literal gait options from the authored params and the cited HUMAN_GAIT_SNEAK data with the toe-first heel angle, then declareWalk and performTravel only create floor targets and bind them to performTravel's module-constant AutoMovieMotionCompiler.human composition.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGait.tiptoe declares: Forwards the walk action through performTravel with the declared tiptoe travel and walkCuts, returning the prepared travel result on its own clock. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
