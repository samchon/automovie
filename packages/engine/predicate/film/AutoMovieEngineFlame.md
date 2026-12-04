# src/film/AutoMovieEngineFlame.ts#AutoMovieEngineFlame.prepareSampleAutoMovieFlame

## @evidence contracts/development/common.md#meaningful-documentation

Preparation reads the authored seed and size. The reader accepts shot-local
seconds and produces independently owned geometry in the emitter frame and
silhouette area in square metres. A caller prepares again for a new seed or size.

## @evidence contracts/development/implementation.md#principled-implementation

The single-time and prepared readers use the same seed, meridian, area integral,
revolution and sway. The gradient noise is read at the requested time, and an
ember keeps its planar disc with time-dependent area for emission.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation creates the seeded noise reader and the fixed meridian once, which
retains a constant number of coefficients. Each read displaces the meridian at
that second, creates its mesh and calculates its area. It retains no sampled
geometry or clock state. Render holds one reader per mounted cue and uses it
while the live shape matches the mounted inputs.
