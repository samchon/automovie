# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.turntable

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing a turntable with its authored push profile and release cue; the compiler drives and coasts the spindle.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored profile and release field in a literal track for the spindle link, computing no angular velocity.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFixture.turntable` keeps its promise: Returns an entity movement placing a turntable with its authored push profile and release cue; the compiler drives and coasts the spindle. The SDK test coverage in `packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.test.ts` (a turntable coasts on at the speed it is let go with) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
