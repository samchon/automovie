# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.escort

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Match pace on the left of the target at personal distance. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanGait.escort` forwards `AutoMovieMotionHumanStep.approach({ ...props, from: 'left', at: 'personal', track: 'pace' })` to `travel` under the `walk` family, leaving personal-space offset and pace matching to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Match pace on the left of the target at personal distance. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
