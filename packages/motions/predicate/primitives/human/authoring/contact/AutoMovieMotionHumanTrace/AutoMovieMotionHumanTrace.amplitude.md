# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.amplitude

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It exposes the declared variation range for a traced path's size, with nominal one and the novice and elite scatter; the Motion compiler applies the variation axis when prepared.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper beyond cloning the constant table `src/internal/trace-timing/HUMAN_TRACE_AMPLITUDE.ts#HUMAN_TRACE_AMPLITUDE` with `structuredClone`; it computes no spread.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrace.amplitude: Motion primitive. It exposes the declared variation range for a traced path's size, with nominal one and the novice and elite scatter; the Motion compiler applies the variation axis when prepared. The public SDK test `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts` ("amplitude returns a fresh nominal trace range with its path scatter") exercises `AutoMovieMotionHumanTrace.amplitude` directly and asserts that amplitude returns a fresh nominal trace range with its path scatter.
