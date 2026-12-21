# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.move

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop moving along authored poses in a frame with a lead hand and optional support; the Motion compiler fits the lead grip and support through the path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyMove` declaration built from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"place, move, prepareLaunch and regrip bind prop placement, keyed paths, launch velocity and twist"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.move`, verifies `type: "custodyMove"` and the two-point path, and admits it through `AutoMovieCompiler.motion.program`. Played prop motion along a path is exercised in feature cases rather than this unit test.
