# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing.ts#AutoMovieMotionHumanCrossing.prepareVault

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a step vault over a named fixture on a clock as long as the crossing, declaring support contacts for palm and feet and phases for planting, palm bearing, step bearing and landing beyond the top for the Motion compiler to solve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls declareStepVault, which only lays out literal contact targets, posture keys and operation-length phases using authored shares and provisional constants; no pose, clearance or contact position is computed there, and the compiler resolves the vault. The bearing hand is required; the parkour vault passes the hand across from the performer's dominant one through AutoMovieMotionHumanDominance when the author names none.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCrossing.prepareVault declares: It returns a step vault over a named fixture on a clock as long as the crossing, declaring support contacts for palm and feet and phases for planting, palm bearing, step bearing and landing beyond the top for the Motion compiler to solve. The public SDK tests packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing.test.ts ("prepareVault plants the left palm and opposite foot to land beyond the top", "prepareVault plants the right palm and opposite foot to land beyond the top" and "prepareVault refuses a missing top prop") exercise AutoMovieMotionHumanCrossing.prepareVault through AutoMovieMotionCompiler.human: the timed vault is expected to compile for either bearing hand with palmBearing, stepBearing and throughLanded events, bearing hand and opposite foot contacts, and a standing end, while a missing top prop is refused with its reason. The compiler currently refuses both timed vaults at phases[0].length.operation because it has no law that times support yet.
