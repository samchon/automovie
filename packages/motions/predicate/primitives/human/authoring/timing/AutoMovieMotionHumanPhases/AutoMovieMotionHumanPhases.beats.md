# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beats

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads a beat clock for the occurrence through the Motion compiler's TimingCompiler beats service, from a tempo or a cue track.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.beats dispatches the context and props to the timing compiler; it reads no cue and places no beat itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.beats reads beats, bars and accents. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts ("beats reads tempo beats, bars, accents and spans the same on every call, and refuses an accent outside the bar") asserts five beats at 120 bpm in bars of four fall at 0, 0.5, 1, 1.5 and 2 s with bars at 0 and 2 s, accents on beats 1 and 3 at 0, 1 and 2 s and spans of 0.5 s, the same on a second call, and that accent 3 in a bar of two is refused on accents[0]. "beats reads a cue track exactly or regularized from the action offset and refuses missing or short tracks" asserts a drums track read from offset 10 gives beats at 0.2, 0.7 and 1.5 s exactly and 0.2, 0.85 and 1.5 s regularized, an absent event is a participant finding, and a count of 5 from three pulses is refused on count with the three beats it has.
