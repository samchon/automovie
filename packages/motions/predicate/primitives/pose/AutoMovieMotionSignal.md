# src/primitives/pose/AutoMovieMotionSignal.ts#AutoMovieMotionSignal.speak

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a face that takes named shapes at stated times, such as a mouth that speaks. The author gives the values of each shape, the coordinates that the act owns with their values at rest, the cues with begin, end and share, the time of a change and the ramp. They form one public `tracks` source of type `intervals`.

`declareTracks` (`src/internal/statement/declareTracks.ts`) puts the source into a group with an empty `way`. It names where the compiler writes the tracks: from `begin`, into `way`, with ids that start with `signal`, and with the moment `end`. The blending of neighbouring cues, the merging of owned coordinates and the last time belong to the compiler.

Cues are neither sorted nor checked, and a cue whose shape is missing is left for the compiler to report. `says.ts` and the scaffold example `speaks.ts` build speech with it. The owned coordinates and the overlapping cues are cases in `AutoMovieMotionSignal.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/pose/AutoMovieMotionSignal.ts#AutoMovieMotionSignal.measure

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares joints that follow a measured signal, such as the loudness of a voice. The author gives the samples as seconds and numbers, and for each coordinate the rows that relate a number to a value. The result is a public `tracks` source of type `samples` with exactly these two lists and the ramp.

The function shares `declareTracks` with `speak`. It looks up no row and interpolates no sample. `owned` tells the compiler whether the coordinate is held to the read value or only moved, and it passes through as a flag.

`voiceCases.ts` moves a jaw by a recorded level with it. The reading between rows and beyond the last one is checked in `AutoMovieMotionSignal.test.ts`, and the changed ramp in `AutoMovieMotionSignal.manner.test.ts`. Neither has run on this revision, and independent review is outstanding.

- satisfied: true
