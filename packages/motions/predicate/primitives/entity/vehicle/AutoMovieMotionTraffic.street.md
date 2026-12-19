# src/primitives/entity/vehicle/AutoMovieMotionTraffic.ts#AutoMovieMotionTraffic.street

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a group movement declaring driven spacing for traffic on authored lane trajectories; the compiler routes and times vehicles and signals.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Packs the street props into a literal driven spacing record, deriving no vehicle positions or signal phases.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionTraffic.street` keeps its promise: Returns a group movement declaring driven spacing for traffic on authored lane trajectories; the compiler routes and times vehicles and signals. The SDK test coverage in `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionTraffic.test.ts` (street traffic enters its lane on the film clock and goes at the green, a car on a lane the street lacks is refused at its lane) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
