# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.trudge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use slow walking with the authored shortened stride and reduced swing. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanGait.trudge` forwards `AutoMovieMotionHumanStep.prepareWalk({ ...props, pace: 'slow' })` with shortened authored `stride` and reduced `armSwing` to `travel` under the `walk` family, leaving slow-step timing and footfalls to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Use slow walking with the authored shortened stride and reduced swing. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
