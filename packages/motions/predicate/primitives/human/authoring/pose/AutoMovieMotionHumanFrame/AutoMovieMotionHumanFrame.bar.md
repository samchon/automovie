# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.bar

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads a grip frame on a prop's named bar at an action second through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile bar; the Motion compiler resolves affordance and reach.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.bar forwards the bar props to the frame compiler's bar query and returns its result or refusal unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.bar declares: Reads a grip frame on a prop's named bar at an action second through AutoMovieMotionFrameCompiler.compile bar, resolving the affordance and reach. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("bar intersects its height span at the midpoint or authored height and wall reads the face in front of a toe") calls bar on a rotated bar prop at the midpoint and at an authored height, checks both resulting positions, checks a height beyond the bar span refuses with a reach finding on height, and checks a missing bar site reports an affordance finding.
