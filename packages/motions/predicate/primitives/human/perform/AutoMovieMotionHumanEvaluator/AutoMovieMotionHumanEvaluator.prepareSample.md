# src/primitives/human/perform/AutoMovieMotionHumanEvaluator.ts#AutoMovieMotionHumanEvaluator.prepareSample

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the prepared sample reader from src/internal/evaluator/evaluatorPrepareSample.ts#evaluatorPrepareSample for the body, compiled motion and still flag, exposing posture and closed goals at action seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanEvaluator.prepareSample calls evaluatorPrepareSample, which binds prepareEvaluation over the compiled motion's tracks; the helper belongs to the Motion compiler's evaluator playback path and computes no new motion during preparation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEvaluator.prepareSample returns a sample reader exposing a prepared motion's posture and closed goals at an action second. The public SDK test 'returns the posture and closed goals of a prepared motion at an action second' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanEvaluator.prepareSample.test.ts compiles a brace motion and verifies the posture, slot-zero closed goals, plants, seeds, weight and repeatable reads with the still flag both true and false.
