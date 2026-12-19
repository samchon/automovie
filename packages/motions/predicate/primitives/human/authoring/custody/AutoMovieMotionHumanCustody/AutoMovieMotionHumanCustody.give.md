# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.give

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the giver's half of a prop hand-over at a shared meeting; the Motion compiler places the meeting, moves the giving hand and transfers custody.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyGive` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.give: Motion primitive. It declares the giver's half of a prop hand-over at a shared meeting; the Motion compiler places the meeting, moves the giving hand and transfers custody. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody give keeps the prop, giving hand and meeting") exercises `AutoMovieMotionHumanCustody.give` directly and asserts that custody give keeps the prop, giving hand and meeting.
