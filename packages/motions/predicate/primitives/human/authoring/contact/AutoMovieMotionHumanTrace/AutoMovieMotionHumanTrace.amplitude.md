# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.amplitude

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An authored range is copied onto the path axis. There is no measured general scatter for novice and expert traces.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanTrace.amplitude` returns `{ ...structuredClone(range), axis: "path" }`, cloning caller-supplied bounds without sampling scatter, evaluating skill curves or resolving path length.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

An authored range is copied onto the path axis. There is no measured general scatter for novice and expert traces. The public SDK test packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts ("amplitude returns a fresh nominal trace range with its path scatter") asserts novice and elite are 1 on the path axis with scatter [0.1, 0.05], and that changing one returned copy leaves the next call's novice at 1 in a distinct object.
