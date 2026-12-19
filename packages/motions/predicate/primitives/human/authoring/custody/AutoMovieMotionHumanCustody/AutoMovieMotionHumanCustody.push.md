# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.push

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a carrier pushed, pulled or dragged by handles with resistance, optional path and instants; the Motion compiler solves the hands, lean and carrier travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and returns the literal `custodyPush` operation from the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.push` keeps its promise: Motion primitive. It declares a carrier pushed, pulled or dragged by handles with resistance, optional path and instants; the Motion compiler solves the hands, lean and carrier travel. The namespace SDK cases in `packages/motions/src/executable/cases/feature/custodyFeatures.ts` (custody-bend-pole-beyond-its-length) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
