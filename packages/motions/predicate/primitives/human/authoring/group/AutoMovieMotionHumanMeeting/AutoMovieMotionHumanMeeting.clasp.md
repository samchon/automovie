# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.clasp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one hand closing round a partner's same-side hand as a `handClose` operation; the Motion compiler fits the closed fingers to the partner's palm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it builds the literal `handClose` props and selects the partner's `palmLeft` or `palmRight` site from the given side, with no computed pose or contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"clasp and mesh declare handClose and meetingPose operations that admit in programs"` in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts` imports `AutoMovieMotionHumanMeeting` from `@automovie/motions`, asserts `clasp` emits a `handClose` operation targeting the partner's `palmRight` site from `contact` to `part`, and admits it in a compiled program via `AutoMovieCompiler.motion.program`. Played finger-flexion closure and partner hand contact are not exercised by this unit test.
