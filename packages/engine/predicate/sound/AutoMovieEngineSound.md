# src/sound/AutoMovieEngineSound.ts#AutoMovieEngineSound.lowerFilmSoundEvents

## @evidence contracts/development/common.md#meaningful-documentation

The lowering reads each shot on its own time and places the result on the film's exclusive frame span. It describes the frame-count domain and the refused clocks and shot evidence.

## @evidence contracts/development/implementation.md#principled-implementation

Entry start and end are clipped to the film's frame count before frame correction. Each correction changes a safe-integer frame index and stays within the film, even when the time-to-frame product overflows.

## @evidence contracts/development/implementation.md#efficient-algorithms

The lowerer builds the spans once. It prepares each shot once, samples each realized occurrence once, and places that sample on each admitted output frame.
