# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.ropeTraverse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Traverses named rope holds through apparatusRopeTraverse, declaring an AutoMovieMotionHumanBase.climb along a hands route over traverse and settle phases and returning the prepared traverse.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusRopeTraverse wraps the authored holds, body, seconds and hold data in a literal climb route and parameter-free phase declarations and binds them to its human motion law declaration compiled by `compiler.motion.prepare` with a grip-keeping cut; the compiler solves each hand transfer.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanApparatus.ropeTraverse` transfers a hanging one-hand grip hand over hand between fixed named holds and keeps the final grip through the settle hold while zero seconds is refused on end; its test `ropeTraverse transfers hand over hand and keeps the final grip through its hold` in `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.test.ts` verifies release1/grasp2/settle timing, the transferred left-hand grip keeping the second point through the hanging end, the hold option lengthening the final hang, and the zero-seconds refusal.
