# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.share

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a shared meeting's per-role meeting frame targets, width, dwell and optional amplitude; the Motion compiler finds the meeting place from both bodies and places each role's surface.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/meeting-contacts/declareHumanMeetingShare.ts#declareHumanMeetingShare`, which reads the literal row of `HUMAN_MEETING_KINDS` and maps role names to meeting frame target records. It computes no point or timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.share names the place where each role's hand makes a contact of one kind, so both hands meet between the two bodies. The public SDK test "share brings both roles' palms together between the two bodies on one agreed clock, and dwell holds them for the kind's dwell, for each pairing of bodies", in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts`, plays a `handshake` and a `highFive`. Two performers stand 0.6 m apart face to face, `m-average` with `f-small` in both orders. Each plays its own role on one `agreed` clock: an approach `aimed` at its role's frame with the shared `width`, a contact of `dwell`, and a parting. A right-hand `reachArm` palm goal on the role's frame runs from the contact to the parting.

Each case requires:

- both performers reach `contact` on the same second, by two opposed orders;
- the two right palms meet within `AutoMovieCoreFilmTolerance.SITE` at `contact`;
- the bounds every motion keeps, and the same poses from two plays.

The test fails at HEAD in all 4 cases on the bounds alone; every promise of the meeting holds. The fingers pass into the partner's hand or forearm, by 33.4 mm in a handshake and 20.7 mm in a high five. The approaching arm passes into the trunk by 10.3 to 14.3 mm in a handshake, and a fingertip into the head by 36.0 mm in a high five. This is the open #5422.

The test does not measure the contact's height or its share of each reach, `amplitude`, a stated `prop` or `at`, a side rule, a left hand, or the kinds other than `handshake` and `highFive`.
