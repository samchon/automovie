# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bind crawl to a counted chest-down cycle sequence with an optional balance operation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds AutoMovieMotionHumanBase.crawl with the authored kind, count, stride and lift across lower, counted down (cycle * count) and optional inchworm rising phases plus an optional balanceKeep operand. Computes no limb-swing trajectories, stride kinematics or floor-clearance integration.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` (`"fixed palm and knee transfer times lead into three diagonal crawl cycles"` and `"translated crawl cycles retain their phase on reverse reads and follow the entered heading"`). The tests prepare `crawl` through `AutoMovieCompiler.motion.prepare` and verify diagonal liftoff ordering, reverse-read phase retention, and travel along the entered heading.
