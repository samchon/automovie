# src/primitives/human/perform/AutoMovieMotionHumanEvaluator.ts#AutoMovieMotionHumanEvaluator.prepareRead

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the prepared-motion posture reader from src/internal/evaluator/evaluatorPrepareRead.ts#evaluatorPrepareRead for the body and compiled motion, reading tracks and live inputs at action seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanEvaluator.prepareRead calls evaluatorPrepareRead, which prepares step readers through prepareEvaluation and preparePlantPreparedPosture in the Motion compiler's evaluator path; it reads a compiled motion and never plans, fits or retimes the film.
