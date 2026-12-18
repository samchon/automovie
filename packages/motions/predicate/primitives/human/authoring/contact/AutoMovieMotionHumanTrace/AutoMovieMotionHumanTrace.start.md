# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.start

## @evidence ../../../../../../src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.start

Motion primitive. `start` forwards to `packages/motions/src/internal/motion-compiler/path/prepareTraceStart.ts#prepareTraceStart`, which also serves a repeated stroke's start through `packages/motions/src/internal/motion-compiler/timing/readRepeatStart.ts#readRepeatStart`. There `packages/motions/src/internal/trace-timing/humanTracePathLayout.ts#humanTracePathLayout`, the path layout the motion compiler also times traces from, lays the path, and the first laid point is returned as an offset frame target of the caller's frame with `AutoMovieCoreQuaternion.identity`. The primitive itself reads and computes nothing.
