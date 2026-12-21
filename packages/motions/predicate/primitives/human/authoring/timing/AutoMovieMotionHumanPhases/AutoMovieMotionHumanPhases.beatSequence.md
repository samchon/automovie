# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beatSequence

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the `IAutoMovieMotionHumanPhases.IBeatSequenceTiming` that `src/internal/beat-clock/declareHumanBeatSequence.ts#declareHumanBeatSequence` declares: a beat-clock timing and its lead-in windows. The Motion compiler times the clock from the tempo or the cue track during preparation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.beatSequence only forwards the spec to declareHumanBeatSequence, which names each lead-in and beat; it reads no cue, places no beat second and fits no window.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two public SDK tests in `packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts` — `"beatSequence declares lead-in windows whose compiled clock lands each beat on its tempo or cue second and holds after the last"` and `"beatSequence is refused through the compiler when its cue track gives fewer beats than the count"` — exercise `AutoMovieMotionHumanPhases.beatSequence` through `AutoMovieCompiler.motion.prepare`.
