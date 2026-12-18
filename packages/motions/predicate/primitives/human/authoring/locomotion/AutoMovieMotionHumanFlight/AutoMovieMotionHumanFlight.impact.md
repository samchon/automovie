# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.impact

## @evidence ../../../../../../src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.impact

Motion primitive. It submits IImpact to `src/primitives/compiler/AutoMovieMotionWalkCompiler.ts#AutoMovieMotionWalkCompiler.compile` and executes the bound request with the supplied context. The compiler service `src/internal/motion-compiler/flight/impact/prepareFlightImpact.ts#prepareFlightImpact` checks launch, plane and phase order, then prepares the airborne and landing tracks. On success it joins the tracks, retains only the landing contacts and declares launch and landing events. The primitive passes through the IAutoMovieMotionHumanPreparedPart result, including the airborne part when landing fails.
