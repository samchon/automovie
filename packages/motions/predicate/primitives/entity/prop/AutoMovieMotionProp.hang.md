# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.hang

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a mate movement hanging the carrier at the wearer's hip on the belt line clear of the pelvis; the compiler places the hang from the body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal hip seat record from the body profile reference and authored hip parameters, without computing a pelvis clearance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.hang: Returns a mate movement hanging the carrier at the wearer's hip on the belt line clear of the pelvis; the compiler places the hang from the body. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("hang places a carrier at the wearer") exercises `AutoMovieMotionProp.hang` directly and asserts that hang places a carrier at the wearer.
