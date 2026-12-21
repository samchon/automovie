# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.length

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanOperationLength naming the repeat; the Motion compiler measures how long the repeated stroke takes at its pace or cycle seconds when it times the phase.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.length returns { type: "operation", operation } for the given repeat; it measures no stroke and computes no seconds.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two passing tests in `packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts` — `"of, jointOrbit and length declare repeated strokes and operation-backed phase lengths"` and `"prepare refuses repeated stroke operations as service until the repeat law is bound"` — verify `AutoMovieMotionHumanRepeat.length` admits through `AutoMovieCompiler.motion.program` and that `motion.prepare` refuses unbound repeated-stroke preparation with a `service` finding.
