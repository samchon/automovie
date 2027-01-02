# src/model/AutoMovieGeometryPartTolerance.ts#AutoMovieGeometryPartTolerance.measureSpatialTolerance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measureSpatialTolerance` delegates to `src/internal/part-model/measurePartSceneTolerance.ts#measurePartSceneTolerance`, measuring local spatial distance and angular tolerance bounds across compiled part models, rigs and space fallback geometry under the geometry tolerance policy. It handles every admitted input set, returns null when no positive extent exists, and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the distance and angle tolerance bounds or null are produced.
- Shape construction: No shape is constructed; local extents and mechanism scales are measured from compiled records.
- Spatial queries: Bounds come from extents of model/rig geometry rather than point queries against other shapes.
- Coupling: Part-model extents, rig link/joint/channel scales and fallback space occurrences are coupled into one local tolerance decision.
- Numerical decisions: Extents and angular scales use binary64 arithmetic under `AutoMovieGeometryTolerance.POLICY`; nonpositive extent yields null.
- Approximation: The measured tolerance is a derived scene-scale policy bound rather than an exact shape error; no additional fitting is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All extents are measured from the supplied objects in one pass with transient state and no hidden cache.

- satisfied: true
