# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing.ts#AutoMovieMotionHumanCrossing.prepareVault

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a step vault over a named fixture on a clock as long as the crossing, declaring support contacts for palm and feet and phases for planting, palm bearing, step bearing and landing beyond the top for the Motion compiler to solve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls declareStepVault, which only lays out literal contact targets, posture keys and operation-length phases using authored shares and provisional constants; no pose, clearance or contact position is computed there, and the compiler resolves the vault. The bearing hand is required; the parkour vault passes the hand across from the performer's dominant one through AutoMovieMotionHumanDominance when the author names none.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Four passing tests in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing.test.ts` (`"vault recovery starts when the second landing frees the palm"`, `"an authored vault preserves each unequal phase length and its contact boundaries"`, and `"prepareVault declares a four-phase support crossing for the ... palm and opposite foot"` for left and right hands) verify `AutoMovieMotionHumanCrossing.prepareVault` phase clocks, contact boundaries, recovery timing, and program admission through `AutoMovieCompiler.motion.program`.
