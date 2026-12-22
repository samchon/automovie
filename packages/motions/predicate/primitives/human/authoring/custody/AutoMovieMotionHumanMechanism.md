# src/primitives/human/authoring/custody/AutoMovieMotionHumanMechanism.ts#AutoMovieMotionHumanMechanism.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One `drive` operation comes back. It names a prop, one of its joints and how far that joint has travelled at each instant. The outcome is the state of the mechanism. The motion between the keys, the limits of the joint and the parts that follow it are the compiler's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the author's keys in the operation and changes none of them. It knows no axis, no range and no shape of the prop.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanMechanism.test.ts` turns an empty office chair a quarter to its left and back, twice. It asks for a backrest that goes to the right by the first key, stays until the second and is where it began at the end, and for the same poses in both plays. A joint named `spin`, which the chair lacks, must be refused on `articulation` with that name.
