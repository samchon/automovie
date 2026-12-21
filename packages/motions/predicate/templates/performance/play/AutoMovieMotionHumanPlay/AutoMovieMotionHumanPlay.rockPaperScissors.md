# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.rockPaperScissors

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Template `AutoMovieMotionHumanPlay.rockPaperScissors` composes `AutoMovieMotionHumanBase.entered`, `AutoMovieMotionHumanPose.keys` (three entry-relative elbow pumps `pump1`–`pump3` on `${p.side}Arm`) and `AutoMovieMotionHumanHand.sequence` (holding `p.fist` through `show` and revealing `p.signs[p.sign]` from `reveal` to `relax`), decisive at `reveal` with optional gesture recovery inertialization.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function uses only simple authored arithmetic (`p.beat - p.rise` for each downstroke and `p.flexion + p.pump` for each peak) to emit pose and digit key declarations; joint interpolation, hand articulation and recovery blending belong to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK feature cases in `packages/motions/src/executable/cases/feature/playFeatures.ts` (`"round"`) compile `AutoMovieMotionHumanPlay.rockPaperScissors` and judge the compiled pump count and sign reveal together with the shared joint-range, clearance, continuity and balance verdicts.
