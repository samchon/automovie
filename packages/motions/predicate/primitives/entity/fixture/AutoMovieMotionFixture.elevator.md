# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.elevator

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing an elevator and declaring per-trip door and car track profiles with rated limits; the compiler drives the elevator.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Flattens the authored trips into literal shut, depart, arrive and open track records using the given duration, landing values and rated limits only.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFixture.elevator: Returns an entity movement placing an elevator and declaring per-trip door and car track profiles with rated limits; the compiler drives the elevator. The public SDK test `packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.test.ts` ("an elevator rides between its landings and moves the doors at each stop") exercises `AutoMovieMotionFixture.elevator` directly and asserts that an elevator rides between its landings and moves the doors at each stop.
