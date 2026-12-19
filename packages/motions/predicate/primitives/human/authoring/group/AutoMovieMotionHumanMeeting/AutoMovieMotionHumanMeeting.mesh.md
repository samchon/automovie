# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.mesh

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a key pose for two or more performers with role frames, contacts and window; the Motion compiler fits the named joints and anchors to their bodies.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `meetingPose` operation holding the props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.mesh declares a group key pose with its roles, frame and contacts as a meetingPose operation. The public SDK tests 'declares a mesh key pose and compiles it while refusing missing roles or joints' and 'meeting mesh keeps the roles, frame and key pose in a meetingPose operation' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts verify the operation declaration, compiled mesh pose and refusals for missing roles or joints.
