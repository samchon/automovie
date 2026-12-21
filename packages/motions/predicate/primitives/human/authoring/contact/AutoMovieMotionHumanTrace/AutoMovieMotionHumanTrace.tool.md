# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.tool

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a held tool's tip drawing an authored polyline at the stated speed; the Motion compiler solves the tip path and arm trajectory.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Assembles the literal `traceAlong` operation for the held tool site and polyline without computing curve samples or pose frames.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"tool and length declare a held tool's tip drawing the polyline at the stated speed"` in `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts` constructs `AutoMovieMotionHumanTrace.tool`, pairs it with `AutoMovieMotionHumanTrace.length`, checks the emitted `traceAlong` declaration, and admits it through `AutoMovieCompiler.motion.program`.
