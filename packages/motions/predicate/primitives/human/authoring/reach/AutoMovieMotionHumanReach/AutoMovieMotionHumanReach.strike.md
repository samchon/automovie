# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a body point driving through a target at a speed and returning; the Motion compiler plans the strike path and velocity.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `strike` operation record without evaluating any strike position.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.strike drives a point of the body through its target at a stated speed and brings it back. The public SDK test "strike drives the palm through its target and brings it back, faster at the contact for a faster stated speed, for any body" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` checks this. On the `m-average` and `f-small` bodies, the right palm strikes a point at chest height ahead of the right shoulder at 4 m/s. The test requires four things:

- the palm meets the point at `impact`;
- the hand ends within `AutoMovieCoreFilmTolerance.SITE` of where it started;
- the play keeps the bounds every motion keeps, and two plays give the same poses;
- on `m-average`, the hand moves faster at the contact when 6 m/s is stated than when 4 m/s is.

The hand's speed is measured across a window of one `AutoMovieCoreFilmTolerance.REFINEMENT` step at the stated speed on either side of the contact. The test does not compare it with the stated value, so the stated speed itself stays unmeasured.

The test fails until the compiler gains a service for `strike` (#5396).
