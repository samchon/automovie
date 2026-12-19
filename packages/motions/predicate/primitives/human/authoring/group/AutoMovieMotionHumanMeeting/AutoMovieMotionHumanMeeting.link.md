# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.link

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares hands, elbow, forearm or chest kept on a partner while both move, with lead or follow role and compliance; the Motion compiler keeps the contact through the motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `meetingLink` operation from the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.link keeps a hand, an elbow, a forearm or the chest on a partner while both move. The public SDK test "link keeps the stated hand on the partner's waist through its window, and refuses no holds, the performer itself as partner, or compliance on the lead, for any body", in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts`, plays `m-average` and `f-small` pairs. Performer `b` stands 0.5 m to `a`'s right, both facing +Z. On phases `reach` 0.8 s and `held` 0.8 s, `a` declares a `lead` link with its right hand bearing on `b`'s `kidneyLeft` from `held` to the end. The link keeps a hand already there, so the same action lays the right palm on that site by `held` with a `AutoMovieMotionHumanReach.arm` `contact` goal.

The test requires:

- `a`'s right palm meets `b`'s `kidneyLeft` from `held` to the end of the film;
- a bearing contact of `a`'s right hand on `b` is open at `held`;
- the bounds every motion keeps, and the same poses from two plays;
- no holds are refused on `groups[0][0].props.holds`;
- the performer as its own partner is refused on `groups[0][0].props.partner`;
- `compliance` on a `lead` is refused on `groups[0][0].props.compliance`.

The three refusals hold for both bodies at HEAD. The played link fails for both bodies. The reaching arm's path passes through `b`. For `f-small`, a finger is 69 mm in `b`'s spine at 0.71 s; for `m-average`, one is 111 mm in `b`'s hips at 0.50 s. At `held` the palm is 37.6 mm (`f-small`) and 42.3 mm (`m-average`) off `kidneyLeft` instead of meeting it. This is the open #5460.

The test does not measure a `follow` role, `anchor`, `delay`, a compliant follower, a grip hold, or a link through a walk.
