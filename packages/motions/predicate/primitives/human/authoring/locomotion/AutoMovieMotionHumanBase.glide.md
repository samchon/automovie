# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.glide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares gliding on a moving deck, worn runners or an edge as a glide operation with authored support path, strokes, stop and knee flexion for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal glide declaration directly from props and calls no helper; the compiler computes the sliding or rolling contact motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.glide declares: It declares gliding on a moving deck, worn runners or an edge as a glide operation with authored support path, strokes, stop and knee flexion for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("glide travels on worn runners and refuses an unsupported body-on glide") verifies AutoMovieMotionHumanBase.glide through AutoMovieMotionCompiler.human: a runner glide advances the root along the authored path and ends standing with deterministic continuous in-range posture, while a body-on glide is refused on the on.type axis.
