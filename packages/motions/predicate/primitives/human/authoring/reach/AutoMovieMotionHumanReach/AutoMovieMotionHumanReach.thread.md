# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.thread

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a limb passing through or withdrawing from a garment opening between the named instants; the Motion compiler solves the limb path and the opening contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it returns the literal `reachThread` operation with its props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.thread passes a limb through a garment's opening between the opening and clear instants. The public SDK test "thread passes either hand through its sleeve of a worn jacket from the opening to the clear, for any body" in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` checks this. On the `m-average` and `f-small` bodies, the performer picks up a stage jacket and lays it on the collar. Then each side's arm is threaded `on` through its sleeve opening. The test requires four things:

- the opening comes before the clear;
- at the opening, the threading hand lies within half the sleeve's width of the sleeve's opening site, so it is inside the opening;
- the hand travels at least `AutoMovieCoreFilmTolerance.SITE` from the opening to the clear;
- the play keeps the bounds every motion keeps, and two plays give the same poses.

The test does not measure which way the hand moves through the sleeve after the opening.

The test fails at HEAD. Threading no longer refuses the jacket that `jacketOn` seats (#5406). The remaining failures are:

- `m-average`, right side: the play is refused on `groups[0][0].props.reach` because the posed grip cannot take the sleeve's entry, opening and exit in one roll;
- the other three cases: at the opening, the hand is 103.1 to 148.3 mm from the sleeve's opening site. The limit is 95 mm;
- the same three cases: during the preceding `AutoMovieMotionHumanHandling.pickUp`, the left arm passes 10.7 to 16.3 mm into the spine. The limit is 10 mm (#5361).

The roll refusal and the missed opening are open under #5413, whose cause is not yet located.
