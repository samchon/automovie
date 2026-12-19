# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.team

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns one legged movement per horse in a team, each hitched to the pole at its authored hitch spacing and rank; the compiler places the horses.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps each authored horse with the chosen EQUINE_HITCHES entry's spacings and ranks into a literal hitched trajectory, without computing relative positions.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionEquineRide.team` keeps its promise: Returns one legged movement per horse in a team, each hitched to the pole at its authored hitch spacing and rank; the compiler places the horses. The SDK test coverage in `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.test.ts` (a four-in-hand stands each horse its spacings beside the pole and its ranks ahead, and all walk on) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
