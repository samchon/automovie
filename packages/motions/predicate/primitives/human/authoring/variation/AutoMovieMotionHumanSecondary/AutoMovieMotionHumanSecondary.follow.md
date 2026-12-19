# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartFollow declaration { type: "follow", props } for the authored bone chain, driver, window and compliance values; the Motion compiler solves the settling follow motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.follow constructs only the literal follow operation from its props with no helper, integration or overshoot calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanSecondary.follow declares: Returns the IAutoMovieMotionHumanPartFollow declaration { type: "follow", props } for the authored bone chain, driver, window and compliance values; the Motion compiler solves the settling follow motion. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
