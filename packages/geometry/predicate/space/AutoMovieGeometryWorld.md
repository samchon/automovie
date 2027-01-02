# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.heightfield

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`heightfield` delegates to `src/internal/world-surface-height/prepareWorldHeightfield.ts#prepareWorldHeightfield`, baking a world-height callback into a row-major rectangular lattice and throwing the first invalid-input reason or constraint error. It serves every admitted heightfield input and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the baked world heightfield surface is produced.
- Shape construction: The height callback runs once per lattice point in increasing Z row and X column order into a rectangular surface record.
- Spatial queries: No spatial query is performed during baking beyond evaluating the callback at each generated point.
- Coupling: Lattice dimensions, coordinates and sampled heights are coupled in one validation pass so invalid fields are refused before use.
- Numerical decisions: Coordinates and heights are binary64 values; invalid dimensions, nonfinite coordinates or heights produce the helper's constraint errors.
- Approximation: The heightfield represents the callback only at sampled lattice points; interpolation between samples is defined by later surface readers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The heightfield is baked once per call and returned for reuse by height queries; no cross-request cache is used.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareHeightfield

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareHeightfield` delegates to `src/internal/world-surface-height/prepareWorldHeightfield.ts#prepareWorldHeightfield`, returning a structured result with the baked lattice or all independent field/sample-cell findings, refusing unusable lattices. It covers every admitted input and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the baked surface or ordered constraint findings are produced.
- Shape construction: The callback is sampled once per lattice point into the candidate surface; unusable lattices yield no value.
- Spatial queries: No spatial query is performed beyond lattice point evaluation.
- Coupling: Field validation and sampled-cell findings are coupled in one result so callers see all independent faults together.
- Numerical decisions: Dimension, coordinate and height checks use binary64 admission with exact cell addressing; callback exceptions propagate.
- Approximation: The lattice records sampled heights only; later interpolation defines surface values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The lattice is prepared once per call with no retained cache; the returned surface is owned by the caller.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.ramp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ramp` delegates to `prepareRamp` defined in the same file, returning the world plane ramp surface or throwing the first constraint reason. It accepts every admitted ramp input and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the planar ramp surface with footprint polygon, plane rule and walkability is produced.
- Shape construction: Corner points derive from the centreline, unit direction and half-width; plane slopes derive from rise and length.
- Spatial queries: No spatial query is performed; the surface is an analytic plane over a rectangle.
- Coupling: Width, rise, base height and plane representation are coupled through representability checks so accepted ramps retain stated dimensions.
- Numerical decisions: Hypot, unit direction and plane height use binary64 with representability checks and the visual approximation limit for far-origin width/height loss.
- Approximation: Accepted ramps may deviate from stated width or height by at most the visual approximation share (0.5%); unrepresentable ramps are refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function builds a fresh surface per call with no cached state.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareRamp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareRamp` validates all ramp inputs, constructs the planar surface when representable and returns all independent constraint faults with the surface or null. It serves every admitted ramp input and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ramp surface or ordered constraint errors are produced.
- Shape construction: Rectangle corners and plane coefficients are built from the centreline, width and rise after representability checks.
- Spatial queries: No spatial query is performed; checks evaluate the plane at the four corners and endpoints.
- Coupling: Width and plane height checks are coupled to the same corner coordinates so the returned polygon and plane agree.
- Numerical decisions: Binary64 hypot, unit direction, grade and translated plane height are checked against representability and the visual approximation policy; all failures accumulate.
- Approximation: Valid inputs may lose at most 0.5% in width or height as documented; otherwise the ramp is refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call allocates a fresh result and retains no cache or state.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.terrain

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`terrain` explicitly builds a flat world surface at the supplied height, cloning its XZ polygon and setting a constant height rule and walkability. It accepts every admitted terrain input and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the constant-height surface record is produced.
- Shape construction: The footprint polygon is cloned point by point from the input; the plane is constant.
- Spatial queries: No spatial query is performed.
- Coupling: Height rule and polygon are stored together so the surface record is self-contained.
- Numerical decisions: Coordinates and height are copied unchanged in binary64.
- Approximation: The terrain is exactly flat at the given height.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned surface owns a copied polygon so later caller edits cannot change it; no cache or hidden state is used.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSurfaceIndex

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareGroundSurfaceIndex` delegates to `src/internal/world-surface-height/prepareWorldGround.ts#prepareWorldGround` and wraps the reader to return the selected surface index or -1. It covers every admitted world surface list and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ground-surface index (or -1) under a query point is produced.
- Shape construction: Surface footprints and height rules are indexed once for all surfaces; no new shape is constructed.
- Spatial queries: Queries choose the topmost surface at or below the point's below height, using prepared bounding/footprint data.
- Coupling: Surface order and height comparison are coupled so ties resolve by the world's stated precedence and footprint edges count as inside.
- Numerical decisions: Vertical and horizontal tests use binary64 inclusive comparisons defined by the prepared ground.
- Approximation: Footprints and height rules use each surface's declared shape and height rule exactly within their representations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All surfaces are prepared once at call time and the reader reused across probes without rebuilding; no hidden cache exists.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareGroundSurface` copies the surface array, prepares its index via `prepareGroundSurfaceIndex` and returns the selected `IAutoMovieWorldSurface` or null. It handles every admitted surface list and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ground surface under a point or null is returned.
- Shape construction: No shape constructed; the surface index already prepares footprints and height rules.
- Spatial queries: The prepared index selects the topmost surface; a lookup maps index to the copied surface list.
- Coupling: The copied list and index are coupled so returned surfaces match the indexed order even if the caller mutates their array later.
- Numerical decisions: Selection uses the same exact inclusive height/footprint rules as `prepareGroundSurfaceIndex`.
- Approximation: No extra approximation; surfaces use their declared representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The surface index is built once per call and reused by every probe; no global cache is used.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundHeight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareGroundHeight` delegates to `src/internal/world-surface-height/prepareReadGroundHeight.ts#prepareReadGroundHeight`, preparing a world Y height reader for points under a list of surfaces. It serves every admitted surface list and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the world height under a point or null is produced.
- Shape construction: Surface footprints and height rules are prepared once by the shared world-ground preparation.
- Spatial queries: The reader selects the topmost ground at or below the query point and evaluates that surface's height there.
- Coupling: Surface selection and height evaluation are coupled so the reported number belongs to the selected surface.
- Numerical decisions: Planar, constant and lattice height evaluations use binary64 per surface kind; no-ground returns null.
- Approximation: Height between lattice samples uses the surface's interpolation rule; planar/constant surfaces are exact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation builds ground data once and reuses it across point queries; no global cache or mutation exists.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareGroundSample` delegates to `src/internal/world-surface-height/prepareReadGroundSample.ts#prepareReadGroundSample`, preparing a reader for world height and upward normal under a point, with heightfield seam continuity. It accepts every admitted surface list and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ground height and upward normal at the point, or null, are produced.
- Shape construction: Ground footprints and height/normal rules are prepared once.
- Spatial queries: Selection uses the same topmost-ground rule; the chosen surface's height and normal are evaluated at the point.
- Coupling: Heightfield seam sampling couples the normal's cell choice to the same cell used for height, while clamped axes contribute zero slope.
- Numerical decisions: Height and normal evaluation use binary64 arithmetic from the surface rules; no-ground returns null.
- Approximation: Lattice normal interpolation follows the surface's cell scheme; planar and constant surfaces are exact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared ground query is built once and reused by repeated probes; no hidden cache exists.

- satisfied: true

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareSurfaceHeight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSurfaceHeight` delegates to `src/internal/world-surface-height/prepareWorldSurfaceHeight.ts#prepareWorldSurfaceHeight`, preparing a height reader for one surface independently of its footprint. It covers every admitted word surface kind and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the height of the given surface at a point is produced.
- Shape construction: No shape is constructed; the surface's height rule is prepared directly.
- Spatial queries: Height evaluation clamps lattice coordinates beyond extent as documented and does not test footprint membership.
- Coupling: Height rule choice and its prepared evaluator are coupled per surface kind.
- Numerical decisions: Plane, constant and heightfield evaluation use binary64 arithmetic with lattice interpolation where applicable.
- Approximation: Heightfield reads interpolate between stored samples; planar/constant reads are exact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The height reader is prepared once and reused across point queries without rebuilding; no global cache is used.

- satisfied: true
