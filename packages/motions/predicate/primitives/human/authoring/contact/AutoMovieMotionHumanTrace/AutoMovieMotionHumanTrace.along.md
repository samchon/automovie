# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.along

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the traceAlong declaration of a hand surface or a held prop's point moved along a path; the Motion compiler's traceAlong operation places, times and contacts the trace when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrace.along wraps the caller's props as { type: "traceAlong", props }; it reads no frame, measures no path and solves no pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrace.along brings an effector along a path by the instant the trace ends. The public SDK test packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts ("along declares an effector that the compiled body brings to the path's end by the instant the trace ends at") asserts a traceAlong declaration, compiles it over a 0.2 s approach and a fixed 1 s stroke, and asserts the shown tool tip sits on the surface origin at the stroke's start and on the polyline's last point at the end, within the film site tolerance.
