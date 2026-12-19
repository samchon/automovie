# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.transfer

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a prop changing holder at one instant without moving a body; the Motion compiler applies the custody transfer at that instant.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyTransfer` operation holding the given prop, holder and instant.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("transfer passes a held prop to a socket, the other hand or a partner at its instant ...") compiles an arrow passed to a bow's nock, to the other hand and to a partner, for the `m-average` and `f-small` bodies. It checks the mount, the grips and the holds that change at the stated instant for each holder, and the refusals of the holding hand itself, an undeclared socket, a mount on the prop itself and a prop the hand does not hold.
