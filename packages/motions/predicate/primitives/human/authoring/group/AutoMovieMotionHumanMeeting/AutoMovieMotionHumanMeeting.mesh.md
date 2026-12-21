# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.mesh

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a key pose for two or more performers with role frames, contacts and window; the Motion compiler fits the named joints and anchors to their bodies.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `meetingPose` operation holding the props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"clasp and mesh declare handClose and meetingPose operations that admit in programs"` in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts` imports `AutoMovieMotionHumanMeeting` from `@automovie/motions`, asserts `mesh` emits a `meetingPose` operation with the authored roles, frame, contacts and `contact`..`part` window, and admits it in a compiled program via `AutoMovieCompiler.motion.program`. Played contact-offset preservation, foot anchoring and absent-role refusal are not exercised by this unit test.
