# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.lunge

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a lunge onto a leading foot and an optional step back as a stepLunge operation carrying the authored foot, travel distance and instants for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the supplied props in the literal stepLunge record and calls no helper; the compiler solves the lunge pose and foot landing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.lunge declares: It declares a lunge onto a leading foot and an optional step back as a stepLunge operation carrying the authored foot, travel distance and instants for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "lunge steps the leading foot forward and back") compiles AutoMovieMotionHumanStep.lunge through the public compiler and checks that the leading leftFoot carries a contact after stepping.
