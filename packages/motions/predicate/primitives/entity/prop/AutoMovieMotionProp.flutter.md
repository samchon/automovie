# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutter

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a thin plate released in air over level ground; the compiler simulates its falling flutter.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Creates a literal plate shape with the authored chord, thickness, density and spin turning and attaches a level plane, without aerodynamic computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.flutter: Returns a rigid movement declaring a thin plate released in air over level ground; the compiler simulates its falling flutter. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("flutter drops a thin plate through still air to its landing") exercises `AutoMovieMotionProp.flutter` directly and asserts that flutter drops a thin plate through still air to its landing.
