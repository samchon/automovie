# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.swagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use normal walking with the supplied elbow bend and swing. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanGait.swagger` forwards `AutoMovieMotionHumanStep.prepareWalk({ ...props, pace: 'normal' })` with authored `elbows` and `armSwing` to `travel` under the `walk` family, leaving carriage kinematics and footfalls to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Use normal walking with the supplied elbow bend and swing. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
