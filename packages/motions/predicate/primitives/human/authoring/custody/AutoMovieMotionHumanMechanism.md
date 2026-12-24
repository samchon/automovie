# src/primitives/human/authoring/custody/AutoMovieMotionHumanMechanism.ts#AutoMovieMotionHumanMechanism.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One `drive` operation comes back. It names a prop, one of its joints and how far that joint has travelled at each instant. The outcome is the state of the mechanism. The motion between the keys, the limits of the joint and the parts that follow it are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the author's keys in the operation and changes none of them. It knows no axis, no range and no shape of the prop.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanMechanism.test.ts` turns an empty office chair a quarter to its left, and two chairs of other widths a quarter to their right. The backrest has to go to the other side each time, stay until the second key, end where it began and come out the same in a second play. A joint named `spin`, which the chair lacks, is refused with that name. A joint with a limit, driven past it, is not played.

- satisfied: false
