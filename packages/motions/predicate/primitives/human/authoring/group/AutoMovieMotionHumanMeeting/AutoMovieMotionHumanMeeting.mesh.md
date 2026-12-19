# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.mesh

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a key pose for two or more performers with role frames, contacts and window; the Motion compiler fits the named joints and anchors to their bodies.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `meetingPose` operation holding the props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.mesh holds a key pose of two or more performers, fitted to their own bodies. The public SDK test "mesh fits a key pose of two performers to their bodies, keeping its contact's offset and its anchored ankle at their places in the frame, and refuses an absent role", in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts`, plays two `m-average` performers. They stand at their key poses' places in a world frame 2 m aside and turned 90 degrees, and each plays its role on one `agreed` clock: `come` 0.8 s, `hold` 0.6 s and `back` 0.6 s. The key pose brings both arms forward. It keeps the `lead`'s right hand against the `follow`'s left hand and anchors the `lead`'s left foot, from `hold` to `back`.

The test requires:

- at `hold`, the `lead`'s right hand minus the `follow`'s left hand equals the key pose's offset turned into the frame, within `AutoMovieCoreFilmTolerance.SITE`;
- at `hold`, the `lead`'s left foot lies at the anchor's place in the frame, within `SITE`;
- a `role` named in no entry of `roles` is refused on `groups[0][0].props.role`.

It passes at HEAD.

The test does not measure the pose between `hold` and `back`, a key pose solved on one body and played on another, more than two roles, an explicit contact `offset`, or the bounds every motion keeps.
