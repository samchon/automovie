# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.approach

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares walking up to a target and stopping short of it as a timed travel operation, carrying the target, gap, tracking side, avoidance subjects, pace, manner and effort for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only assembles gap, avoid, effort and manner option records from authored props and hands the resulting travel declaration to AutoMovieMotionHumanBase.travel and declareTimedTravel; no distance, speed or approach pose is computed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.approach declares: It declares walking up to a target and stopping short of it as a timed travel operation, carrying the target, gap, tracking side, avoidance subjects, pace, manner and effort for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
