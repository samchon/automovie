# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareHit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares a reader where a ray first meets a body's skin through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile hit for the performer, length, links and delay; the Motion compiler certifies the hit frame.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.prepareHit returns the hit-service reader from AutoMovieMotionFrameCompiler.compile; the ray intersection and outward normal are evaluated only in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.prepareHit declares: Prepares a reader where a ray first meets a body's skin through AutoMovieMotionFrameCompiler.compile hit for the performer, length, links and delay; the Motion compiler certifies the hit frame. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("prepareHit reads the first chest skin frame along a ray and refuses bad rays") shoots a ray from ahead of the fixture body's chest toward it through the chest link, checks the hit lies before the ray origin on the chest side with its frame normal facing the ray and repeats identically, checks a zero direction refuses at parameter direction, and checks an absent entity reports a participant finding.
