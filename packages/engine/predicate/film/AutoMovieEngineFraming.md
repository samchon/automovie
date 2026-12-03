# src/film/AutoMovieEngineFraming.ts#AutoMovieEngineFraming.prepareFormationSubjectBox

## @evidence contracts/development/common.md#meaningful-documentation

The surrounding formation-box documentation describes the world footprint in metres and the horizontal radius and vertical member extent that widen it. This operation prepares that footprint for an already sampled formation motion.

## @evidence contracts/development/implementation.md#principled-implementation

The formation transform places the eight design-box corners through the sampled cue. The extrema of those transformed corners bound the slot positions. Horizontal expansion uses the nonnegative projection radius, and the two vertical extrema include the corresponding end of the member's height interval.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation binds the formation's design corners, anchor, facing, member extent and radius once. Each read applies only the sampled formation state and returns one box, without reading any cue or retaining samples.
