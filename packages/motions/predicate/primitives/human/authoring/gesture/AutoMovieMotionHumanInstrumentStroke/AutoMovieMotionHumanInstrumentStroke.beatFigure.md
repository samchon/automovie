# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.beatFigure

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the timed baton operation and clock declared by src/internal/conducting/declareHumanBeatFigure.ts#declareHumanBeatFigure from authored ictuses, bars and beat source; the Motion compiler traces the tip on its beats.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanInstrumentStroke.beatFigure forwards to declareHumanBeatFigure, which builds beat phases, trace paths and rebound data from HUMAN_BEAT_FIGURE_HALF/RISE citations and the caller's ictus coordinates without solving motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanInstrumentStroke.beatFigure declares: Returns the timed conducting beat figure clock and sided hand operation player for the authored baton, ictuses, bars and tempo. The public SDK test packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.test.ts ("beatFigure names one beat per ictus over the authored bars and mirrors the figure by hand") calls beatFigure for two bars at 90 bpm, checks prepare, raised and beat.1 through beat.6 phases, a holder-sided reach-arm operation for each hand, seven trace times with a rebound path whose six points mirror inward x by hand while preserving up, checks one bar changes the phases, and checks repeated calls match.
