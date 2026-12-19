# src/primitives/human/perform/AutoMovieMotionHumanEvaluator.ts#AutoMovieMotionHumanEvaluator.prepareSample

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the prepared sample reader from src/internal/evaluator/evaluatorPrepareSample.ts#evaluatorPrepareSample for the body, compiled motion and still flag, exposing posture and closed goals at action seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanEvaluator.prepareSample calls evaluatorPrepareSample, which binds prepareEvaluation over the compiled motion's tracks; the helper belongs to the Motion compiler's evaluator playback path and computes no new motion during preparation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEvaluator.prepareSample declares: Motion playback reader. Returns the prepared sample reader from src/internal/evaluator/evaluatorPrepareSample.ts#evaluatorPrepareSample for the body, compiled motion and still flag, exposing posture and closed goals at action seconds. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
