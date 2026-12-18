# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.coordination

## @evidence ../../../../../../src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.coordination

The one-argument call returns an ICoordinationQuery containing the segment count, duration and optional discipline or skill. It needs no performer. The context overload submits that same declaration to `src/primitives/compiler/AutoMovieMotionVariationCompiler.ts#AutoMovieMotionVariationCompiler.compile` and binds the returned reader immediately.

The coordination branch calls `src/internal/seeded-variation/varyHumanCoordination.ts#varyHumanCoordination` at binding. It checks the chain and duration, resolves the explicit or occurrence skill, and returns the segment gains, delays, coupling and cited ranges or the original refusal.
