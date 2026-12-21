# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartOf declaration { type: "of", props } of a repeated stroke; the Motion compiler's repeat operation places the cycles, their events and the return to the start when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.of wraps the stroke, count, pace and instants under the of tag; it times no cycle and writes no joint.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two passing tests in `packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts` — `"of, jointOrbit and length declare repeated strokes and operation-backed phase lengths"` and `"prepare refuses repeated stroke operations as service until the repeat law is bound"` — verify `AutoMovieMotionHumanRepeat.of` admits through `AutoMovieCompiler.motion.program` and that `motion.prepare` refuses unbound repeated-stroke preparation with a `service` finding.
