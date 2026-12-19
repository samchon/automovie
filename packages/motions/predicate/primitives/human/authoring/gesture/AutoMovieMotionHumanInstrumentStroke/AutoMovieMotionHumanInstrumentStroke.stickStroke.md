# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.stickStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the timed stick-stroke operation and clock from src/internal/percussion-strokes/declareHumanStickStroke.ts#declareHumanStickStroke for the authored surface and raised height; the Motion compiler solves the arm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanInstrumentStroke.stickStroke forwards to declareHumanStickStroke, a declaration builder that names the face site, raised proportional frame and transport phases without evaluating any trajectory.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanInstrumentStroke.stickStroke raises a held stick's face to a stated height above a surface, strikes the surface and raises the face again. The public SDK test "stickStroke raises the held stick's face to the stated height, meets the surface and raises it again, for either hand, a varied height and any body", in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.test.ts`, plays the returned clock and operation with `AutoMovieMotionHumanCustody.prepareCarry` of the stick. The stick is held at its grip, and an `AutoMovieArchetypeSideDrum` is fixed before the striking hand. The test runs both hands on `m-average` and `f-small`, with heights of 0.1 m, 0.2 m, and a range of 0.12 to 0.2 m.

Each case requires:

- `ready`, `contact1` and `recover` come in order;
- at `ready` and at `recover`, the stick's `face` lies the stated height from the drum's `head`, within `AutoMovieCoreFilmTolerance.SITE`;
- at `contact1`, the face meets the head;
- the hand grips the stick at all three instants;
- the bounds every motion keeps, and the same poses from two plays.

The test fails at HEAD in all 12 cases, and no case is refused. The face misses every goal:

- at `ready` and `recover`, it lies 78.1 to 147.5 mm from the head, whatever the stated height;
- at `contact1`, it lies 45.9 mm (`f-small`) to 70.2 mm (`m-average`) from the head.

The displayed held site misses its frame goal without a refusal, which is the open #5413.

The test does not measure the face's speed into the head, or the arm's return after `recover`.
