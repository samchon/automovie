# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.bar

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads a grip frame on a prop's named bar at an action second through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile bar; the Motion compiler resolves affordance and reach.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.bar forwards the bar props to the frame compiler's bar query and returns its result or refusal unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.bar declares: Reads a grip frame on a prop's named bar at an action second through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile bar; the Motion compiler resolves affordance and reach. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
