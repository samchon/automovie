# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutterInWind

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring the same falling plate under an authored world wind; the compiler simulates the wind-driven flutter.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Reuses the flutter declaration and attaches the authored wind record, deriving no gusts or aerodynamic force itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.flutterInWind: Returns a rigid movement declaring the same falling plate under an authored world wind; the compiler simulates the wind-driven flutter. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("flutterInWind carries a falling plate downwind") exercises `AutoMovieMotionProp.flutterInWind` directly and asserts that flutterInWind carries a falling plate downwind.
