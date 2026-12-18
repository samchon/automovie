# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.textile

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It lays out a cloth panel or cord as a prop that bends using the model's size, mass and thickness; the Motion compiler handles its deformation under contacts, gravity and grips.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls the namespace's own `prop` with the model's affordances and then attaches the literal soft textile descriptor (resolution, contact, solver and boundaries from props). No geometry or simulation is computed in the primitive.
