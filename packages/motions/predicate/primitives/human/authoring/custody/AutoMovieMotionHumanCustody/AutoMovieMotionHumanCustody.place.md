# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.place

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop set down, worn or mounted on another prop with its stages, approach and freedom; the Motion compiler places the prop and changes its carrier.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `custodyPlace` operation from the given props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.place` keeps its promise: Motion primitive. It declares a held prop set down, worn or mounted on another prop with its stages, approach and freedom; the Motion compiler places the prop and changes its carrier. The namespace SDK cases in `packages/motions/src/executable/cases/feature/custodyFeatures.ts` (custody-bend-pole-beyond-its-length) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
