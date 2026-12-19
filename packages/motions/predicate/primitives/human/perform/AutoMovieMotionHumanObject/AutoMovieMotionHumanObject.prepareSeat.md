# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareSeat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It names an object's seat and its footrest and handhold data for sitting actions; the Motion object compiler reads the seat affordance the sitter follows.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/compiler/AutoMovieMotionObjectCompiler.ts#AutoMovieMotionObjectCompiler.seat`, which selects the named or first seat affordance and copies its literal depth, back, astride, mount, footrest and handhold fields. The primitive computes no seat transform.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.prepareSeat: Motion primitive. It names an object's seat and its footrest and handhold data for sitting actions; the Motion object compiler reads the seat affordance the sitter follows. The concrete case `carrier-car-get-in` in `packages/motions/src/executable/cases/feature/carrierFeatures.ts` exercises `AutoMovieMotionHumanObject.prepareSeat` through the public motion composition.
