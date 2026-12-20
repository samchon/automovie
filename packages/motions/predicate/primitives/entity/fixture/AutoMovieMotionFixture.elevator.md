# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.elevator

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The car and its shared and landing-specific doors use one indexed travel. The compiler schedules each phase under the rated limits.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The movement passes the stop table unchanged and names four cues per trip. The compiler selects followers and refuses overlapping trips and unknown stops.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.test.ts` exercises `AutoMovieMotionFixture.elevator` in "an elevator rides between its landings and moves the doors at each stop".
