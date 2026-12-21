# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareCarry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop carried by its holding hands, either turning with the hand or staying upright; the Motion compiler carries the prop and keeps the grips.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyCarry` operation with its props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"tool, prepareCarry and loose declare wielded sites, upright carry and own-line release"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.prepareCarry`, verifies `type: "custodyCarry"` and `orientation: "upright"`, and admits it through `AutoMovieCompiler.motion.program`. Played carried-prop orientation is exercised in feature and scene suites rather than this unit test.
