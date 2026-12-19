# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.move

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a held prop moving along authored poses in a frame with a lead hand and optional support; the Motion compiler fits the lead grip and support through the path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyMove` declaration built from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.move` keeps its promise: Motion primitive. It declares a held prop moving along authored poses in a frame with a lead hand and optional support; the Motion compiler fits the lead grip and support through the path. The SDK cases in `packages/motions/src/executable/cases/feature/benchFeatures.ts` (bench-hip-thrust, bench-press) and `packages/motions/src/executable/cases/feature/floorStationFeatures.ts` (floor-burpee) and `packages/motions/src/executable/cases/feature/matFeatures.ts` (mat-push-up-*, mat-side-plank-*, mat-sun-salutation) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
