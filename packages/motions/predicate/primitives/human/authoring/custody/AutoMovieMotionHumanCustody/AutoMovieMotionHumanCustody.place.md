# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.place

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop set down, worn or mounted on another prop with its stages, approach and freedom; the Motion compiler places the prop and changes its carrier.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `custodyPlace` operation from the given props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.place: Motion primitive. It declares a held prop set down, worn or mounted on another prop with its stages, approach and freedom; the Motion compiler places the prop and changes its carrier. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody place keeps prop, hand, destination and instants") exercises `AutoMovieMotionHumanCustody.place` directly and asserts that custody place keeps prop, hand, destination and instants.
