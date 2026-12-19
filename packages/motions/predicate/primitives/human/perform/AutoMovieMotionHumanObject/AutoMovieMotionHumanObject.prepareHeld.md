# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareHeld

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It binds fixed offsets for a two-handed prop fit and returns the Motion compiler's reader from two displayed hand grip frames to a fresh prop frame; the compiler grip fit centers the grips and preserves their spacing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/motion-compiler/grip/prepareObjectHeldFit.ts#prepareObjectHeldFit`, which constructs the grip offsets and fit reader through `src/internal/object-grips/prepareHumanPropGripOffset.ts#prepareHumanPropGripOffset` and `prepareHumanPropGripFit.ts#prepareHumanPropGripFit`. The primitive only returns that reader; the fit computation belongs to the compiler-owned service path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.prepareHeld: Motion primitive. It binds fixed offsets for a two-handed prop fit and returns the Motion compiler's reader from two displayed hand grip frames to a fresh prop frame; the compiler grip fit centers the grips and preserves their spacing. The public SDK test `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts` ("object prepareHeld places the prop so both grips keep their offsets") exercises `AutoMovieMotionHumanObject.prepareHeld` directly and asserts that object prepareHeld places the prop so both grips keep their offsets.
