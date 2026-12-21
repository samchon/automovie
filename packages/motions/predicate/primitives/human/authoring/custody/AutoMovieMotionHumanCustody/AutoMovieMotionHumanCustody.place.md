# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.place

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop set down, worn or mounted on another prop with its stages, approach and freedom; the Motion compiler places the prop and changes its carrier.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `custodyPlace` operation from the given props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"place, move, prepareLaunch and regrip bind prop placement, keyed paths, launch velocity and twist"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.place`, verifies `type: "custodyPlace"`, and admits it through `AutoMovieCompiler.motion.program`. Played placement onto a mount or rest is exercised in handling feature cases rather than this unit test.
