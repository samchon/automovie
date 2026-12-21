# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.beatFigure

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The beat clock and both holder-dependent traces share the same named beats. The bars, tempo, lead, hand frames and rebound dimensions are authored.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanInstrumentStroke.beatFigure` expands `bars * ictuses` into named `beat.<n>` phase descriptors and left/right mirrored `rebound` trace stages under a holder-selected `sided` operand; tempo timing, cue locking and arm inverse kinematics are computed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK tests in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.test.ts` ("beatFigure meets each ictus on its beat with the holding hand's baton tip, high and inward where the figure says, for either hand and any body" and "beatFigure spaces its beats by the stated tempo, so a slower tempo spaces them wider") play conducting figures for both hands on `m-average` and `f-small` and compare 90 bpm against 120 bpm. On HEAD, both tests fail because every case is refused with `motion.reach` service error "The stroke requires a different path or contact law." on `trace`.
