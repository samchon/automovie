# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.overHead

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a rigid shell or neck loop going over a head, or coming off; the Motion compiler solves the overhead arm, head and prop path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only returns the literal `reachOverHead` operation with the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.overHead lifts a held rigid shell over the crown, seats it on the head and lets go of it. The public SDK test "overHead lifts a held helmet over the crown, seats its wear site on the head and lets go of it, for any body" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` checks this. On the `m-average` and `f-small` bodies, the right hand holds a cycling helmet at hip height before the body. The test requires four things:

- `lifted`, `placed` and `release` come in order;
- the helmet's `wear` site meets the crown at `release` and at the film's end;
- neither hand grips the helmet at the end;
- the play keeps the bounds every motion keeps, and two plays give the same poses.

The test fails until the over-head route clears the head (#5405) and the helmet's seated pose does too (#5410). On HEAD, the compiler refuses the traverse over the crown. The head or body gap is -2.29 mm at 62.5% of it on `m-average` and -3.05 mm at 50.0% on `f-small`, against a -2.00 mm minimum.
