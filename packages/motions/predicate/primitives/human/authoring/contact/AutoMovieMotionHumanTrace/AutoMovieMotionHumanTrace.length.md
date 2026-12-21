# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.length

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares an operation-backed phase length measured from a `traceAlong` stroke; the Motion compiler evaluates its duration from the path and pace.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns the literal operation-length descriptor referencing the supplied trace operation without measuring arc length or time.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"tool and length declare a held tool's tip drawing the polyline at the stated speed"` in `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts` constructs `AutoMovieMotionHumanTrace.tool` and `AutoMovieMotionHumanTrace.length`, checks the declared operation and phase-length binding, and admits them through `AutoMovieCompiler.motion.program`.
