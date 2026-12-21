# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.affect

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The affect layer carries the declared pulse trains and their amplitudes and durations.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.affect binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"affect and breath declare additive secondary layers with authored pulse trains and exertion"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.test.ts` imports `AutoMovieMotionHumanSecondary` from `@automovie/motions`, verifies `affect` emits `{ type: "affect", displays }` preserving the authored pulse train, and prepares a standing performance carrying that layer through `AutoMovieCompiler.motion.prepare` and `read`. Additive affect joint playback and invalid-display refusals on human performances are not yet bound by the human performance compiler.
