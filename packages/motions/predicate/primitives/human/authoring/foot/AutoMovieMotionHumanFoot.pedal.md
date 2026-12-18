# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pedal

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares pressing and releasing a pedal with the ball of the foot as a footPlant on the live track from start to end, passing the authored articulation, pivot, strokes and staging in its press declaration.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body forwards the authored fields to the local plant builder with literal foot point, live track and start and end names; it performs no pedal solve or arithmetic and the Motion compiler resolves the press.
