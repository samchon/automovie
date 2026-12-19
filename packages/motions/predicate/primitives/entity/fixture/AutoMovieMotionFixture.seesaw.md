# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.seesaw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring minimum-jerk tracks for a seesaw's initial settling and each push; the compiler times and drives the beam.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Maps the limit, rock and push list into track profiles alternating between literal stops, with no profile evaluation or physics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFixture.seesaw: Returns an entity movement declaring minimum-jerk tracks for a seesaw's initial settling and each push; the compiler times and drives the beam. The public SDK test `packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.test.ts` ("a seesaw drops on release and each push sends it to the other stop") exercises `AutoMovieMotionFixture.seesaw` directly and asserts that a seesaw drops on release and each push sends it to the other stop.
