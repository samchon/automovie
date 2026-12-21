# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.follow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Match pace behind the target at social distance. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanGait.follow` forwards `AutoMovieMotionHumanStep.approach({ ...props, from: 'behind', at: 'social', track: 'pace' })` to `travel` under the `walk` family, leaving trailing social distance and pace matching to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Match pace behind the target at social distance. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
