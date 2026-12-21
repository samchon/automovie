# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.tiptoe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use the authored heel elevation and gait parameters. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanGait.tiptoe` forwards `AutoMovieMotionHumanStep.prepareWalk(props)` carrying the required `gait.heels` elevation to `travel` under the `walk` family, leaving forefoot-bearing kinematics and route duration to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Use the authored heel elevation and gait parameters. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
