# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.approach

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use the requested target, gap and tracking mode. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanGait.approach` passes `AutoMovieMotionHumanStep.approach(props)` directly to `travel` under the `walk` family, letting the compiler measure target distance, step count, footfalls and travel duration.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Use the requested target, gap and tracking mode. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
