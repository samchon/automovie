# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.jointOrbit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanRepeat orbit stroke { type: "orbit", ...props } for AutoMovieMotionHumanRepeat.of; the Motion compiler's repeat operation circles the joints when it compiles the repeat.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.jointOrbit spreads the bones and range shares under the orbit tag; it computes no angle.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two passing tests in `packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts` — `"of, jointOrbit and length declare repeated strokes and operation-backed phase lengths"` and `"prepare refuses repeated stroke operations as service until the repeat law is bound"` — verify `AutoMovieMotionHumanRepeat.jointOrbit` admits through `AutoMovieCompiler.motion.program` and that `motion.prepare` refuses unbound repeated-stroke preparation with a `service` finding.
