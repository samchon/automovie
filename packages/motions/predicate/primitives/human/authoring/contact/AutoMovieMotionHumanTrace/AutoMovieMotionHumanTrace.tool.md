# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.tool

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the traceAlong declaration of a held tool's point drawn along a path, the same declaration AutoMovieMotionHumanTrace.along gives; the Motion compiler's traceAlong operation places and times the stroke when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrace.tool narrows the effector to a held prop point and returns along(props) unchanged; it reads no prop, measures no path and solves no pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrace.tool draws a held tool's tip along a polyline at a pace. The public SDK test packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts ("tool and length declare a held tool's tip drawing the polyline from the stroke's start in the seconds its pace takes") asserts a traceAlong declaration, compiles it over a 0.2 s approach and a stroke phase as long as length(stroke), and asserts the 45 mm path at 60 mm/s takes at least 0.75 s, that the shown tip sits on the surface origin at the stroke's start, and that it sits on the polyline's last point at the end, within the film site tolerance.
