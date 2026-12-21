# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.conduct

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Template `AutoMovieMotionHumanMusic.conduct` selects the two-, three- or four-beat ictus sequence for `2/4`, `3/4` or `4/4` meter, calls `AutoMovieMotionHumanInstrumentStroke.beatFigure`, and composes its holder-selected `sided` operation over `AutoMovieMotionHumanBase.entered` with `strokeStart` aliased to `beat.1` and `strokeEnd` to `beat.<bars * beats>`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function only orders authored ictus points (`down`, `inward`, `out`, `up`) by meter and multiplies `p.bars * ictuses.length` to name the closing beat alias; tempo timing, cue locking, baton rebound curves and arm IK are computed by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK feature cases in `packages/motions/src/executable/cases/feature/musicFeatures.ts` (`"stand"`, `"take"`, `"conduct"`) compile `AutoMovieMotionHumanMusic.conduct` and judge the compiled conducting performance together with the shared joint-range, clearance, continuity and balance verdicts.
