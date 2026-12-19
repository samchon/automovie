# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareHeld

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It binds fixed offsets for a two-handed prop fit and returns the Motion compiler's reader from two displayed hand grip frames to a fresh prop frame; the compiler grip fit centers the grips and preserves their spacing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/motion-compiler/grip/prepareObjectHeldFit.ts#prepareObjectHeldFit`, which constructs the grip offsets and fit reader through `src/internal/object-grips/prepareHumanPropGripOffset.ts#prepareHumanPropGripOffset` and `prepareHumanPropGripFit.ts#prepareHumanPropGripFit`. The primitive only returns that reader; the fit computation belongs to the compiler-owned service path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanObject.prepareHeld` keeps its promise: Motion primitive. It binds fixed offsets for a two-handed prop fit and returns the Motion compiler's reader from two displayed hand grip frames to a fresh prop frame; the compiler grip fit centers the grips and preserves their spacing. The namespace SDK cases in `packages/motions/src/executable/cases/feature/apparatusFeatures.ts` (apparatus-swing-*) and `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
