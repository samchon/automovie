# src/generation/AutoMovieHumanFootBreadth.ts#AutoMovieHumanFootBreadth.measure

## @evidence contracts/development/common.md#meaningful-documentation

Returns extremal foot support and breadth, or typed failures for a missing region, axis, source or station.

## @evidence contracts/development/implementation.md#principled-implementation

The declared foot directions and original support determine the sampled extrema. Geometry errors propagated from the source retain their data.

## @evidence contracts/development/implementation.md#efficient-algorithms

The operator prepares planar support for each contributing source and examines its relevant stations. It creates no raster or drawn skin.
