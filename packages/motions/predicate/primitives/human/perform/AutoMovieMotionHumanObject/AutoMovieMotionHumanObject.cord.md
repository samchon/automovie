# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.cord

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a soft cord prop hung between the ends of a span on an owner's model; the Motion compiler solves the cord's sag, contacts and motion within its length.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns a literal prop record whose `soft` field names the cord's owner, span, mass and contact data; no shape or position is computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanObject.cord` keeps its promise: Motion primitive. It declares a soft cord prop hung between the ends of a span on an owner's model; the Motion compiler solves the cord's sag, contacts and motion within its length. The namespace SDK cases in `packages/motions/src/executable/cases/feature/apparatusFeatures.ts` (apparatus-swing-*) and `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
