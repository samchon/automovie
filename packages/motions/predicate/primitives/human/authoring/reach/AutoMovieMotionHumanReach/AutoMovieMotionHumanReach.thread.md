# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.thread

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a limb passing through or withdrawing from a garment opening between the named instants; the Motion compiler solves the limb path and the opening contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it returns the literal `reachThread` operation with its props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.thread passes a limb through a garment's opening between the opening and clear instants. The public SDK test "thread passes either hand through its sleeve of a worn jacket from the opening to the clear, for any body" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` checks this. On the `m-average` and `f-small` bodies, the performer picks up a stage jacket and lays it on the collar. Then each side's arm is threaded `on` through its sleeve opening. The test requires three things:

- the opening comes before the clear;
- at the opening, the threading hand lies within half the sleeve's width of the sleeve's opening site, so it is inside the opening;
- the hand travels at least `AutoMovieCoreFilmTolerance.SITE` from the opening to the clear;
- the play keeps the bounds every motion keeps, and two plays give the same poses.

The test does not measure which way the hand moves through the sleeve after the opening.

The test fails until threading admits a jacket that `jacketOn` has just seated (#5406).
