# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.doorway

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads near and far sill frames of an obstacle opening through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile doorway; the Motion compiler supplies the sill frames or refusal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.doorway forwards the obstacle and opening props to the frame compiler's doorway query without constructing frames locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.doorway declares: Reads near and far sill frames of an obstacle opening through AutoMovieMotionFrameCompiler.compile doorway, supplying the sill frames or a refusal. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("doorway reads near and far sill frames and refuses missing or ambiguous apertures") supplies an obstacle with two apertures at near and far roots, checks the selected aperture width and near and far sill positions swap with the performer's side, and checks a missing obstacle reports participant/obstacle while a missing aperture reports affordance/aperture.
