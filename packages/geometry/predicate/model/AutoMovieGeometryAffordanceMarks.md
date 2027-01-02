# src/model/AutoMovieGeometryAffordanceMarks.ts#AutoMovieGeometryAffordanceMarks.of

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`of` delegates to `src/internal/affordance-marks/markAffordances.ts#markAffordances`, producing one or two world-coordinate marks per joint or site with arrows along `+Y` and extent outlines, named by stable path and kind ids. It handles every admitted model affordance set and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ordered affordance mark records in world coordinates are produced.
- Shape construction: Arrows and extent outlines are generated from joint/site frames and declared extents; no model shape is modified.
- Spatial queries: Marks are placed by transforming affordance frames with the supplied model placement; no global spatial search is performed.
- Coupling: Affordance kind, id path and frame are coupled into mark naming and geometry so selectors match rendered marks.
- Numerical decisions: World transforms use binary64 composition; extent arrows follow declared dimensions.
- Approximation: Mark extents reflect the declared affordance reaching arm/surface; no approximate fitting beyond that representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the supplied keys and model affinities per call with no retained cache or mutation.

- satisfied: true

# src/model/AutoMovieGeometryAffordanceMarks.ts#AutoMovieGeometryAffordanceMarks.color

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`color` returns the sRGB hex color for a joint/site mark kind from `AFFORDANCE_MARK_COLORS` in `src/internal/affordance-marks/AFFORDANCE_MARK_COLORS.ts`, defaulting absent kinds to `"site"`. It covers every admitted kind and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the 24-bit sRGB color value is returned.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The color table is shared with mark generation so colors stay uniform.
- Numerical decisions: The lookup is exact integer/string keyed with no tolerance.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the shared constant color table without caching or mutation.

- satisfied: true
