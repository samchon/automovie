# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beatSequence

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPhases.IBeatSequenceTiming that src/internal/beat-clock/declareHumanBeatSequence.ts#declareHumanBeatSequence declares: a beat-clock timing and its lead-in windows. The Motion compiler times the clock from the tempo or the cue track when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.beatSequence only forwards the spec to declareHumanBeatSequence, which names each lead-in and beat; it reads no cue, places no beat second and fits no window.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.beatSequence lands a lead-in window on each beat of a tempo or a cue track. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts ("beatSequence declares lead-in windows whose compiled clock lands each beat on its tempo or cue second and holds after the last") asserts three windows from lift1 to beat1 through lift3 to beat3, compiles the timing through AutoMovieMotionCompiler.human and asserts that 120 bpm with lead 0.5 puts beat1, beat2 and beat3 at 0.5, 1 and 1.5 s, the finish at 1.5 s and the end at 2 s; an occurrence tempo of 0.5 leaves beat3 at 1.5 s; and a drums cue track puts beat2 and beat3 at 1 and 1.75 s and ends after a closing hold of the last interval, at 2.5 s. The test "beatSequence is refused through the compiler when its cue track gives fewer beats than the count" asserts a two-pulse track for a count of 3 is refused on the count axis.
