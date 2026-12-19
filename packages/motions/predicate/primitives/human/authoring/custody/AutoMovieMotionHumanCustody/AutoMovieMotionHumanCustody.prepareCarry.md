# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareCarry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop carried by its holding hands, either turning with the hand or staying upright; the Motion compiler carries the prop and keeps the grips.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyCarry` operation with its props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.prepareCarry` keeps its promise: Motion primitive. It declares a held prop carried by its holding hands, either turning with the hand or staying upright; the Motion compiler carries the prop and keeps the grips. The SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-nock, archery-draw, archery-loose) and `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` (crossbow-aim, crossbow-shoot) and `packages/motions/src/executable/cases/feature/rifleFeatures.ts` (rifle-make-ready, rifle-present, rifle-fire) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
