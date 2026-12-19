# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.affords

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns whether all authored prop conditions hold by applying src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile for the affords query to the occurrence; the Motion compiler evaluates the prop conditions.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.affords dispatches only to AutoMovieMotionFrameCompiler.compile with the caller's props; all site, articulation and condition evaluation runs inside the compiler's frame service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.affords declares: Returns whether all authored prop conditions hold by applying AutoMovieMotionFrameCompiler.compile for the affords query to the occurrence. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("affords checks a prop's presence, sites and articulation travel") supplies a hinge prop with travel 90, calls affords with matching and missing sites and articulation intervals, checks presence, matching site and reachable articulation return true, and checks an absent prop, missing site and out-of-range articulation return false.
