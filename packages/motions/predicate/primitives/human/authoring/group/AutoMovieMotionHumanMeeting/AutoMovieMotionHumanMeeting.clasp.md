# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.clasp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one hand closing round a partner's same-side hand as a `handClose` operation; the Motion compiler fits the closed fingers to the partner's palm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it builds the literal `handClose` props and selects the partner's `palmLeft` or `palmRight` site from the given side, with no computed pose or contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.clasp closes a hand round a partner's same-side hand. The public SDK test "clasp closes each hand's fingers round the partner's same-side hand from the contact until it parts, beyond the same meeting without it, for each pairing of bodies", in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts`, plays a `handshake` meeting as the `share` evidence describes. It plays it twice, with and without a right-hand `clasp` from `contact` to `part`, for `m-average` with `f-small` in both orders, 0.6 m apart.

The test requires:

- for both performers, at `contact` and at `part`, the index, middle, ring and little fingers' knuckle flexion exceeds the unclasped meeting's by at least `AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE`;
- with the clasp, the palms meet from `contact` to `part`;
- with the clasp, the bounds every motion keeps, and the same poses from two plays.

At HEAD every finger closes further in both pairings, and the palms meet throughout. The test fails on the bounds alone: a fingertip passes 33.0 mm into the partner's hand at 2.88 s, besides the approach tangles the `share` evidence states. This is the open #5422.

The test does not measure the left hand, the fingers between `contact` and `part` other than at those two instants, or the hand's opening after `end`.
