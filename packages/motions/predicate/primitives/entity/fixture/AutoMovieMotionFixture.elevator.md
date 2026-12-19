# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.elevator

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing an elevator and declaring per-trip door and car track profiles with rated limits; the compiler drives the elevator.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Flattens the authored trips into literal shut, depart, arrive and open track records using the given duration, landing values and rated limits only.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFixture.elevator` keeps its promise: Returns an entity movement placing an elevator and declaring per-trip door and car track profiles with rated limits; the compiler drives the elevator. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
