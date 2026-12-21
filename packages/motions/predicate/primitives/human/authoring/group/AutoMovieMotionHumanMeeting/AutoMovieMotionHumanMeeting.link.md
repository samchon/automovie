# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.link

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares hands, elbow, forearm or chest kept on a partner while both move, with lead or follow role and compliance; the Motion compiler keeps the contact through the motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `meetingLink` operation from the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"link keeps the right hand bearing on the partner's waist and refuses empty holds, self partner and lead compliance"` in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts` plays `AutoMovieMotionHumanMeeting.link` on `m-average` and `f-small` pairs through `AutoMovieCompiler.motion.prepare`, asserting waist contact and refusals for empty holds, self-partner, and lead compliance. The test currently fails with `motion.fit` `kind: "range"` (`rightHand.flexion = 95.19 deg` at `t = 0.8 s`).
