# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.amplitude

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a copy of the action data src/internal/trace-timing/HUMAN_TRACE_AMPLITUDE.ts#HUMAN_TRACE_AMPLITUDE, a variation range the Motion compiler's variation service draws from.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrace.amplitude returns structuredClone of the stored range; it draws and scales nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrace.amplitude gives the nominal range of a traced path's size. The public SDK test packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts ("amplitude returns a fresh nominal trace range with its path scatter") asserts novice and elite are 1 on the path axis with scatter [0.1, 0.05], and that changing one returned copy leaves the next call's novice at 1 in a distinct object.
