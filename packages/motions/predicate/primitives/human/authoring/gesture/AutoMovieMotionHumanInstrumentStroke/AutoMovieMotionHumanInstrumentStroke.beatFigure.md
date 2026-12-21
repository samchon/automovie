# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.beatFigure

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The beat clock and both holder-dependent traces share the same named beats. The bars, tempo, lead, hand frames and rebound dimensions are authored.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanInstrumentStroke.beatFigure` expands `bars * ictuses` into named `beat.<n>` phase descriptors and left/right mirrored `rebound` trace stages under a holder-selected `sided` operand; tempo timing, cue locking and arm inverse kinematics are computed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanInstrumentStroke.beatFigure beats a metered figure with the held baton's tip, meeting each ictus on its beat. Two public SDK tests in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.test.ts` play the returned clock and operation with `AutoMovieMotionHumanCustody.prepareCarry` of a baton held at its grip. The figure is one bar of two ictuses: `{ inward: 0.5, up: 1 }`, then `{ inward: -0.5, up: 0 }`.

- "beatFigure meets each ictus on its beat with the holding hand's baton tip, high and inward where the figure says, for either hand and any body": the test runs both hands on `m-average` and `f-small` at 90 bpm. Each case requires:
  - `beat.1` comes before `beat.2`;
  - the tip travels at least `AutoMovieGeometryFilmToleranceOperations.FILM_SITE` between them;
  - the holding hand grips the baton at both beats;
  - the bounds every motion keeps, and the same poses from two plays;
  - at `beat.1`, the tip stands more than `SITE` higher and more than `SITE` further inward than at `beat.2`. Inward is +X for the right hand and -X for the left.
- "beatFigure spaces its beats by the stated tempo, so a slower tempo spaces them wider": on `m-average` with the right hand, `beat.2` follows `beat.1` by more at 90 bpm than at 120 bpm.

On `m-average`, the first test's four promises pass for both hands. At 90 bpm the beats lie 0.667 s apart. Both tests fail at HEAD (#5416):

- on `f-small`, each hand is refused because the arm reaches 463 mm and the goal lies 506 mm away;
- at 120 bpm the play is refused because the beats need 0.951 s at the hand's rate limits and their window is 0.875 s.

The figure is sized in fixed metres rather than by the performer.

The tests do not measure the rebound between ictuses, the return after the last beat, a figure locked to a cue track, or more than one bar.
