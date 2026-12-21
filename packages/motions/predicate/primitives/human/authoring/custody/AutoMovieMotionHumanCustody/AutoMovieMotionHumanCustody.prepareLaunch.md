# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareLaunch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop released into flight with its aim, optional swing and the end of the hold; the Motion compiler ends the grip and plans the flight.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and wraps the given props in the literal `custodyLaunch` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"place, move, prepareLaunch and regrip bind prop placement, keyed paths, launch velocity and twist"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.prepareLaunch`, verifies `type: "custodyLaunch"`, and admits it through `AutoMovieCompiler.motion.program`. Played throwing launch is exercised in throwing feature cases rather than this unit test.
