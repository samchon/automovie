# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.transfer

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a prop changing holder at one instant without moving a body; the Motion compiler applies the custody transfer at that instant.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyTransfer` operation holding the given prop, holder and instant.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"transfer declares mount, other-hand and partner-hand custody transfers"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.transfer` for mount, other-hand, and partner-hand destinations, verifies `type: "custodyTransfer"` and `prop`, and admits each declaration through `AutoMovieCompiler.motion.program`. Played custody handoff is exercised in feature and scene suites rather than this unit test.
