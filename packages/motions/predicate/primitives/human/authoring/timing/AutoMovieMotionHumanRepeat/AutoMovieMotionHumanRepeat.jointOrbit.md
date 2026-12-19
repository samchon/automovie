# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.jointOrbit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanRepeat orbit stroke { type: "orbit", ...props } for AutoMovieMotionHumanRepeat.of; the Motion compiler's repeat operation circles the joints when it compiles the repeat.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.jointOrbit spreads the bones and range shares under the orbit tag; it computes no angle.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanRepeat.jointOrbit circles joints within their ranges. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts ("jointOrbit declares a circling stroke that compiles to clinical joint motion returning to its start") asserts the stroke { type: "orbit", bones: ["head"], flexion: 0.5, abduction: 0.25 }, compiles two half-second cycles of it and asserts two rollPeak events, a neck off its start in both flexion and abduction a quarter cycle in, and the neck back at its start angles at 1 s.
