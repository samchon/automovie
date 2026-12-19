# src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.rockPaperScissors

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared rock-paper-scissors round from src/internal/play/playRockPaperScissors.ts#playRockPaperScissors for the authored side, sign, beat, hold, flexion and pump values, composing the three-pump and reveal declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanPlay.rockPaperScissors delegates to playRockPaperScissors, which emits the authored pump and sign digit/reach keys, cue events and phases from parameter data; the Motion compiler solves the fist and finger motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanPlay.rockPaperScissors declares: Returns the prepared rock-paper-scissors round from src/internal/play/playRockPaperScissors.ts#playRockPaperScissors for the authored side, sign, beat, hold, flexion and pump values, composing the three-pump and reveal declarations for the Motion compiler. The public SDK feature cases in packages/motions/src/executable/cases/feature/playFeatures.ts ("round") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
