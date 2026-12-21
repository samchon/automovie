# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.breath

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The breathing layer carries rate and exertion intervals for admission during performance preparation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.breath binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"affect and breath declare additive secondary layers with authored pulse trains and exertion"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.test.ts` imports `AutoMovieMotionHumanSecondary` from `@automovie/motions`, verifies `breath()` and `breath({ rate: 15, exertion })` emit `{ type: "breath", ... }`, and prepares a standing performance carrying that layer through `AutoMovieCompiler.motion.prepare` and `read`. Additive breathing joint playback and out-of-range rate or exertion refusals on human performances are not yet bound by the human performance compiler.
