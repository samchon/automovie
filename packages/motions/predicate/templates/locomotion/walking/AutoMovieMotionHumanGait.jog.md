# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.jog

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Select the jog gait for a running route. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanGait.jog` forwards `AutoMovieMotionHumanStep.prepareWalk({ ...props, pace: 'jog' })` to `travel` under the `run` family (with running interruption policy), leaving flight phases and cadence to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Select the jog gait for a running route. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
