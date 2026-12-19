# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawlDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares lowering from standing onto hands and knees or the front as a crawlDown operation with authored instants and reached posture for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body emits the literal crawlDown declaration with props unchanged and calls no helper or lowering calculation; the compiler resolves the descent supports.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.crawlDown declares: It declares lowering from standing onto hands and knees or the front as a crawlDown operation with authored instants and reached posture for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("crawlDown lowers onto the hands and palms, and refuses prone on the floor plane") exercises AutoMovieMotionHumanBase.crawlDown through AutoMovieMotionCompiler.human, expecting the hips to lower to the hands-and-knees posture with both palms contacting, deterministic continuous in-range motion, and a prone posture refused on the posture axis; the compiled motion currently fails the continuity check with a 0.8906 m root jump in 0.09375 s at sample 4.
