# src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.operate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The hand drives a declared mechanism or inserts a held tip. A withdrawal keeps the prop in hand. Placement leaves the tip at the socket depth.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The compiler measures the approach and solves the contact. Timing, contacts and custody are named operands in the action.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The runtime cases in `packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.declarations.test.ts` cover a moving handle and both insertion outcomes.

AutoMovieMotionHumanAffordance.operate: Motion primitive. It returns the Motion compiler's prepared action for a hand working a mechanism or inserting a held prop; the compiler solves the reach, grip-drive stroke, force and optional balance. The concrete case `affordance-button` in `packages/motions/src/executable/cases/feature/affordanceFeatures.ts` exercises `AutoMovieMotionHumanAffordance.operate` through the public motion composition.
