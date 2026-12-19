# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareLaunch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop released into flight with its aim, optional swing and the end of the hold; the Motion compiler ends the grip and plans the flight.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and wraps the given props in the literal `custodyLaunch` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("prepareLaunch releases the held prop from its hand at the release ...") compiles launches of a tool from either hand. It checks one launch of the named prop at the release, the releasing hand's grip ending there, a different launch for a different aimed velocity, the same launch for the same input, and the refusals of a hand without the prop and of a rebound without restitution.
