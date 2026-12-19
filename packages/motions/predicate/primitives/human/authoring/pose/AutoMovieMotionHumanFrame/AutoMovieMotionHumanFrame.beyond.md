# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.beyond

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads a level heel placement along the entry heading through src/compiler/AutoMovieMotionFrameCompiler.ts#AutoMovieMotionFrameCompiler.compile beyond; the Motion compiler resolves obstacle room and landing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanFrame.beyond dispatches the beyond query to AutoMovieMotionFrameCompiler.compile and passes its frame or finding straight through.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFrame.beyond declares: Reads a level heel placement along the entry heading through AutoMovieMotionFrameCompiler.compile beyond, resolving obstacle room and landing. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.test.ts ("beyond reads the far solid boundary and refuses bad clearance or a missing landing") supplies a solid wall prop and a yawed entry on the near side, checks the accepted placement lies beyond the wall's far boundary, checks negative clearance refuses with a reach finding on clearance, and checks an absent obstacle, missing landing and negative clearance report errors at obstacle, landing and clearance.
