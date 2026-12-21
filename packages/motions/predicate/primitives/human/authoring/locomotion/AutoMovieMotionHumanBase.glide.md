# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.glide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares gliding on a moving deck, worn runners or an edge as a glide operation with authored support path, strokes, stop and knee flexion for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal glide declaration directly from props and calls no helper; the compiler computes the sliding or rolling contact motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing unstaged-prop refusal tests for `rollerSkate`, `windsurf`, `kitesurf`, and `waterSki` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` compose `AutoMovieMotionHumanBase.glide` through `AutoMovieCompiler.motion.prepare`. Staged runner-glide playback is not exercised by unit tests.
