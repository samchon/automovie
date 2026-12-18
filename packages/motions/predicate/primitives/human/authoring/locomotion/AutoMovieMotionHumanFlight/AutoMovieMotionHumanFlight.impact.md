# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.impact

## @evidence ../../../../../../src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.impact

The context overload hands the occurrence and its IImpact request to the motion compiler at `src/internal/motion-compiler/flight/impact/prepareFlightImpact.ts#prepareFlightImpact`. This service checks the launch, support and phase order, tests the vertical velocity at contact and calls prepareFlightArc and prepareFlightLand. It joins the tracks and contacts or preserves the airborne part on landing failure. The primitive returns the prepared part result without sampling the flight.