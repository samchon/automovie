# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartFollow declaration { type: "follow", props } for the authored bone chain, driver, window and compliance values; the Motion compiler solves the settling follow motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.follow constructs only the literal follow operation from its props with no helper, integration or overshoot calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanSecondary.follow declares a chain follow part for a driver, chain, window, frequency and damping. The public SDK tests 'declares a limp chain that swings after its accelerating driver and replays deterministically' and 'refuses an invalid limp chain and response values' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.test.ts verify that the hand follows an accelerating root, replays identically, reports the secondary default keys, and refuses a nonpositive frequency, negative damping or empty chain at their paths.
