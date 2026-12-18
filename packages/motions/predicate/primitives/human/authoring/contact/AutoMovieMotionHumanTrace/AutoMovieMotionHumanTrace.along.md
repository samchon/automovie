# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.along

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Without a context it returns the `traceAlong` declaration of a hand surface or held point along a path; with a context it returns the prepared part or refusal from `src/internal/motion-compiler/path/prepareTraceAlong.ts#prepareTraceAlong`.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The immediate branch constructs `{ type: "traceAlong", props }`; the context branch calls the compiler's `prepareTraceAlong` service, whose preparation reaches `src/internal/trace-placement/prepareHumanHandTraceTrack.ts#prepareHumanHandTraceTrack` and related trace helpers. The primitive stores no solver or check, while that compiler-owned service remains with the Motion compiler owner.
