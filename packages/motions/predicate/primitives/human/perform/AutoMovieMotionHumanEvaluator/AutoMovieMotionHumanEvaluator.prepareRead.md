# src/primitives/human/perform/AutoMovieMotionHumanEvaluator.ts#AutoMovieMotionHumanEvaluator.prepareRead

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. It hands the body and the compiled motion to the compiler entry point `AutoMovieMotionPlaybackCompiler.prepareRead` and returns the posture reader it prepares, which reads the motion's tracks and live inputs at action seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanEvaluator.prepareRead only forwards its arguments to `AutoMovieMotionPlaybackCompiler.prepareRead`. It reads a compiled motion and never plans, fits or retimes it.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEvaluator.prepareRead returns a reader whose posture depends on the motion, the second and the live inputs alone. Reads in any order and repeated reads are equal, and playback reads nothing more of the action's occurrence. The public SDK tests in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanEvaluator.preparedPlayback.test.ts` check this. "a prepared brace reads the same posture in any order and leaves its occurrence unread during playback" prepares `AutoMovieMotionHumanEveryday.brace`, then seals its params and props against any further read. It checks that the postures a quarter and three quarters into the motion differ, and that rereading them in reverse order returns them unchanged. "a prepared foot strike leaves its occurrence unread during playback" states the same for `AutoMovieMotionHumanStrike.footStrike`. It also states that rebuilding or serializing the context during playback is caught. It fails until the compiler serves the `strike` operation (#5396).
