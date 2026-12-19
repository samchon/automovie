# src/primitives/human/perform/AutoMovieMotionHumanEvaluator.ts#AutoMovieMotionHumanEvaluator.prepareSample

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. It hands the body, the compiled motion and the still flag to the compiler entry point `AutoMovieMotionPlaybackCompiler.prepareSample` and returns the sample reader it prepares. That reader gives the posture and the closed goals at action seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanEvaluator.prepareSample only forwards its arguments to `AutoMovieMotionPlaybackCompiler.prepareSample`; it computes no motion while preparing or reading.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEvaluator.prepareSample returns a reader of a prepared motion's posture and closed goals at an action second, and the still flag changes neither. The public SDK test "returns the posture and closed goals of a prepared motion at an action second" in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanEvaluator.prepareSample.test.ts` checks this on a compiled `AutoMovieMotionHumanEveryday.brace` motion. It checks a finite posture with joints and closed goals in slot zero with their goals, plants, seeds and full weight. It also checks that a repeated read is equal, and that a reader prepared with `still` false gives the same posture and closed slots and weights.
