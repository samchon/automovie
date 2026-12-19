# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.dwell

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the ranged phase-length declaration stored on a shared meeting for how long the hands stay together; the Motion compiler resolves the range and times the contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and simply returns the `dwell` field already present on the `shared` declaration, adding no computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.dwell states how long the hands of a shared contact stay together, as a phase's length. The public SDK test "share brings both roles' palms together between the two bodies on one agreed clock, and dwell holds them for the kind's dwell, for each pairing of bodies", in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts`, gives `dwell` as the length of the `contact` phase of a played `handshake` and `highFive`. The pairs are `m-average` with `f-small` in both orders, on one `agreed` clock. Each case requires the seconds from `contact` to `part` to lie between the kind's novice and elite dwell in `kinds()`. That promise holds in all 4 cases at HEAD; the test fails on the bounds of every motion, which the `share` evidence and #5422 state.

The test does not compare skill levels other than `trained`, and does not check the cited dwell values against their sources.
