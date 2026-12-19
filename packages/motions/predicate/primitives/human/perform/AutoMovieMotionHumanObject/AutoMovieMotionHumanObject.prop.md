# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It stages a model as a prop whose affordances become named points with normals, positioned by a placement and optional movement; the Motion object compiler owns placement rotation and affordance point binding.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/compiler/AutoMovieMotionObjectCompiler.ts#AutoMovieMotionObjectCompiler.stage`, which resolves the placement frame, reads the model through `readFilmPropModel` and rotates each affordance's local up axis for its point normal. The primitive itself only binds the returned model and contains no calculation; the compiler service owns this transformation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.prop: Motion primitive. It stages a model as a prop whose affordances become named points with normals, positioned by a placement and optional movement; the Motion object compiler owns placement rotation and affordance point binding. The public SDK test `packages/motions/src/internal/custody/custodyMove.test.ts` ("reads a key stated from the moved prop where the prop was entered") exercises `AutoMovieMotionHumanObject.prop` directly and asserts that reads a key stated from the moved prop where the prop was entered.
