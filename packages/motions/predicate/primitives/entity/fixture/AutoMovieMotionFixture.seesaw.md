# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.seesaw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring minimum-jerk tracks for a seesaw's initial settling and each push; the compiler times and drives the beam.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps the limit, rock and push list into track profiles alternating between literal stops, with no profile evaluation or physics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFixture.seesaw` keeps its promise: Returns an entity movement declaring minimum-jerk tracks for a seesaw's initial settling and each push; the compiler times and drives the beam. The SDK test coverage in `packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.test.ts` (a seesaw drops on release and each push sends it to the other stop) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
