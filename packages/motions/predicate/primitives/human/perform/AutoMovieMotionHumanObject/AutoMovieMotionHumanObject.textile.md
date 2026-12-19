# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.textile

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It lays out a cloth panel or cord as a prop that bends using the model's size, mass and thickness; the Motion compiler handles its deformation under contacts, gravity and grips.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls the namespace's own `prop` with the model's affordances and then attaches the literal soft textile descriptor (resolution, contact, solver and boundaries from props). No geometry or simulation is computed in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanObject.textile` keeps its promise: Motion primitive. It lays out a cloth panel or cord as a prop that bends using the model's size, mass and thickness; the Motion compiler handles its deformation under contacts, gravity and grips. The namespace SDK cases in `packages/motions/src/executable/cases/feature/apparatusFeatures.ts` (apparatus-swing-*) and `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
