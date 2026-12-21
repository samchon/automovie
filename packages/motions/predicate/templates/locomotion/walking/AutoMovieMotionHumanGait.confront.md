# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.confront

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Come face to face from the front. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanGait.confront` forwards `AutoMovieMotionHumanStep.approach({ ...props, from: 'front', at: 'faceToFace' })` to `travel` under the `walk` family, leaving stopping gap, facing alignment and footfalls to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Come face to face from the front. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
