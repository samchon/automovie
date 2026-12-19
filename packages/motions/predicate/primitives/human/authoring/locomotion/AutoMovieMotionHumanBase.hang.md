# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.hang

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares hanging on hand and foot holds and moving from stance to stance as a hang operation with authored stances, holds, instants and rigid-frame option for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It builds the literal hang operation from props unchanged without calling helpers or solving holds; the compiler computes the supported hang.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.hang declares: It declares hanging on hand and foot holds and moving from stance to stance as a hang operation with authored stances, holds, instants and rigid-frame option for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("hang holds the entered hand grips, moves between stances, and refuses no stance") verifies AutoMovieMotionHumanBase.hang through AutoMovieMotionCompiler.human: the compiled hang keeps both hand grips bearing, moves the body to the shifted stance with deterministic continuous in-range posture, and refuses an empty stance list on the stances axis.
