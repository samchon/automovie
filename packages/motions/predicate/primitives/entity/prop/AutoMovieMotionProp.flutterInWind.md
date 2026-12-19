# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutterInWind

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring the same falling plate under an authored world wind; the compiler simulates the wind-driven flutter.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Reuses the flutter declaration and attaches the authored wind record, deriving no gusts or aerodynamic force itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.flutterInWind` keeps its promise: Returns a rigid movement declaring the same falling plate under an authored world wind; the compiler simulates the wind-driven flutter. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
