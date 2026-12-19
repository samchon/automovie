# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.place

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop set down, worn or mounted on another prop with its stages, approach and freedom; the Motion compiler places the prop and changes its carrier.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `custodyPlace` operation from the given props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("place brings the held prop onto its socket by the bearing instant ...") compiles a held tool mounted on a rack hook at two different offsets. It checks the mount at the bearing instant, the placing grip ending there, the evaluated tool on each hook, and the refusals of a tie off a body and of a support by the placing hand.
