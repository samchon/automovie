# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.approach

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares walking up to a target and stopping short of it as a timed travel operation, carrying the target, gap, tracking side, avoidance subjects, pace, manner and effort for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only assembles gap, avoid, effort and manner option records from authored props and hands the resulting travel declaration to AutoMovieMotionHumanBase.travel and declareTimedTravel; no distance, speed or approach pose is computed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.approach declares: It declares walking up to a target and stopping short of it as a timed travel operation, carrying the target, gap, tracking side, avoidance subjects, pace, manner and effort for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "approach stops a chosen gap short of a point and refuses a nearer target") compiles AutoMovieMotionHumanStep.approach to a point, checks the chest stop distance, slow and normal durations, and nearer-target refusal; the public feature cases gait-approach, gait-follow, gait-escort and gait-confront exercise the same operation's approach outcomes and shared verdicts.
