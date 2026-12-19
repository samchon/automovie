# src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.move

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a literal legged movement declaration that moves an entity along a trajectory with planted stances and body fitting; the compiler solves the movement.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Returns type legged with the authored move props spread directly, computing no stance or body placement.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionLegged.move: Returns a literal legged movement declaration that moves an entity along a trajectory with planted stances and body fitting; the compiler solves the movement. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` ("a four-in-hand stands each horse its spacings beside the pole and its ranks ahead, and all walk on") exercises `AutoMovieMotionLegged.move` directly and asserts that a four-in-hand stands each horse its spacings beside the pole and its ranks ahead, and all walk on.
