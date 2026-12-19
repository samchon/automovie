# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.textile

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It lays out a cloth panel or cord as a prop that bends using the model's size, mass and thickness; the Motion compiler handles its deformation under contacts, gravity and grips.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls the namespace's own `prop` with the model's affordances and then attaches the literal soft textile descriptor (resolution, contact, solver and boundaries from props). No geometry or simulation is computed in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.textile: Motion primitive. It lays out a cloth panel or cord as a prop that bends using the model's size, mass and thickness; the Motion compiler handles its deformation under contacts, gravity and grips. The public SDK test `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.test.ts` ("folds a towel with two native material grips through lift and lay") exercises `AutoMovieMotionHumanObject.textile` directly and asserts that folds a towel with two native material grips through lift and lay.
