# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareLaunch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop released into flight with its aim, optional swing and the end of the hold; the Motion compiler ends the grip and plans the flight.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and wraps the given props in the literal `custodyLaunch` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.prepareLaunch: Motion primitive. It declares a held prop released into flight with its aim, optional swing and the end of the hold; the Motion compiler ends the grip and plans the flight. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody prepareLaunch keeps the released prop, hands and flight aim") exercises `AutoMovieMotionHumanCustody.prepareLaunch` directly and asserts that custody prepareLaunch keeps the released prop, hands and flight aim.
