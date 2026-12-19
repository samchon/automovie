# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.link

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares hands, elbow, forearm or chest kept on a partner while both move, with lead or follow role and compliance; the Motion compiler keeps the contact through the motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `meetingLink` operation from the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.link declares a meeting link holding the partner, holds, role and compliance window. The public SDK tests 'declares a link with its partner, holds, role and compliance and compiles or refuses it' and 'meeting link keeps the partner, holds and role in a meetingLink operation' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts verify the meetingLink operation, preserved props, compilation and invalid-window refusals.
