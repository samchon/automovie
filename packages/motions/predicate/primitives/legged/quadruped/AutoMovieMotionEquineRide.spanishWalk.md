# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.spanishWalk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Request straight foreleg swings to the specified angle.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.spanishWalk` returns `{ type: 'swing', ...props, effectors: ['leftFore', 'rightFore'], straight: true }` directly; elevated forelimb arcs and walk stance preservation are computed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride spanishWalk compiles the straight foreleg swing` in `AutoMovieMotionEquineRide.test.ts` attaches `spanishWalk({ ...WINDOW, turn: -60 })` to a walking horse and verifies positive compiled duration.
