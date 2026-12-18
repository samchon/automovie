# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.bounced

## @evidence ../../../../../../src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.bounced

Motion primitive. `bounced` times a trampoline bout and returns an `IAutoMovieResult` of its seconds and heights. It submits the bed as a bounced request to `src/primitives/compiler/AutoMovieMotionWalkCompiler.ts#AutoMovieMotionWalkCompiler.compile`. On execution the compiler reads the body mass from the occurrence and passes it with the bed to the motion compiler's `packages/motions/src/internal/motion-compiler/flight/bounce/measureFlightBounce.ts#measureFlightBounce`. The admission of the bed, the spring depth and the flight and contact times are computed there.
