# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieIrradianceGrid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`autoMovieIrradianceGrid` delegates to `src/internal/film-shading/irradianceGrid.ts#irradianceGrid`, laying out a probe grid from lower corner, bounds and spacing with X-fastest ordering and optional position cap. It applies to every admitted probe request and computes only layout positions, not lighting mass or shape.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only origin, pitch, counts and ordered probe positions are produced.
- Shape construction: No shape is constructed; positions derive from bounds and spacing arithmetic.
- Spatial queries: No spatial query is performed; positions are enumerated in the volume's defined order.
- Coupling: Count derivation, position cap widening and representability checks are coupled so the returned pitch and positions fit.
- Numerical decisions: Counts use the documented `floor(steps + 1e-12*steps) + 1` rule; world-space precision near large origins is checked against half a percent of pitch.
- Approximation: Grid positions are exact generated coordinates; widening pitch when over capacity changes the grid explicitly rather than omitting positions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function builds one fresh grid and position list per call with no cache; exactly one pass over generated positions is performed.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieIrradianceOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`autoMovieIrradianceOf` delegates to `src/internal/film-shading/irradianceOf.ts#irradianceOf`, evaluating nine spherical-harmonic coefficients for a receiver direction and returning RGB lux. It covers every admitted probe and normal and computes no geometry or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the three-channel irradiance is produced from the nine coefficients.
- Shape construction: No shape is constructed; the direction is normalized from any finite scale.
- Spatial queries: No spatial query is performed.
- Coupling: Coefficient evaluation and normalization are coupled so the basis is taken at the unit normal.
- Numerical decisions: Normalization and dot products use binary64; a zero direction returns black and range overflow raises RangeError as documented.
- Approximation: The order-2 series is evaluated as-is; the documented possibility of slight negative values is not clamped.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the supplied probe coefficients directly with no retained state or cache.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieSliceVisibility

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`autoMovieSliceVisibility` delegates to `src/internal/film-shading/sliceVisibility.ts#sliceVisibility`, evaluating the closed-form cosine-weighted visibility one screen-space slice contributes with two clamped horizons. It applies to every admitted angle tuple and computes no volume or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the scalar slice visibility is produced.
- Shape construction: No shape is constructed; angles and normal length enter the closed-form expression.
- Spatial queries: No spatial query is performed.
- Coupling: Horizon clamping to the hemisphere around the normal and the closed-form integral are coupled in one formula.
- Numerical decisions: Trigonometric evaluation and clamping use binary64; caller preconditions bound inputs to the stated ranges.
- Approximation: The slice integral follows the stated analytical expression; no numerical integration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The computation is stateless with no retained state or hidden cache.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieSphericalBasis

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`autoMovieSphericalBasis` delegates to `src/internal/film-shading/sphericalBasis.ts#sphericalBasis`, returning the nine real spherical harmonics of bands 0 to 2 at a direction in canonical band order. It serves every direction and matches the renderer's GLSL products; no shape or physical quantity is computed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the nine basis values are produced.
- Shape construction: No shape is constructed; basis polynomials are evaluated directly from coordinates.
- Spatial queries: No spatial query is performed.
- Coupling: The constants are shared with the irradiance projections so bake and query use identical bases.
- Numerical decisions: Constant normalizations and coordinate products are evaluated in binary64 without tolerance.
- Approximation: The analytic harmonics are evaluated exactly up to binary64 rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is pure per call and allocates only the returned array; no cache is retained.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`projectAutoMovieIrradianceProbe` delegates to `src/internal/film-shading/projectIrradianceProbe.ts#projectIrradianceProbe`, projecting six cube-face radiance buffers through exact solid angles onto order-2 harmonics convolved for irradiance and checking back-face coverage against 2π steradians. It validates every admitted cube and computes no mesh shape or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the baked irradiance probe coefficients and validity from the supplied cube are produced.
- Shape construction: No shape is constructed; face solid angles are computed from texel corner coordinates on the unit-distance face plane.
- Spatial queries: No spatial query is performed; each texel direction and exact solid angle is integrated over the six faces.
- Coupling: Texel radiance, basis and solid-angle weights are coupled in one accumulation per face so the six faces cover exactly 4π.
- Numerical decisions: Solid angles use the stated `atan2` corner formula; back-face validity uses total solid angle with a tie counted valid; coefficient overflow raises.
- Approximation: Order-2 truncation is the explicit approximation with the documented error guidance; no additional smoothing is applied.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The projection processes each cube once with no retained cache; a prepared projection exists as a separate operation when repeated cubes share frames.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.prepareIrradianceProjection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareIrradianceProjection` delegates to `src/internal/film-shading/prepareIrradianceProjection.ts#prepareIrradianceProjection`, preparing one projection of cube faces with fixed side length and axes for a sequence of cubes. It produces independent coefficients per call from current buffers and computes no geometry or mass beyond the projection weights.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the frame-dependent projection weights and the cube-evaluating closure are prepared.
- Shape construction: Texel directions, basis values and solid angles are precomputed once for the fixed face frame instead of per cube.
- Spatial queries: No spatial query is performed; each cube reads its buffers in face order through prepared weights.
- Coupling: Fixed-frame weights and strict back-face solid-angle limits are coupled in the closure so every cube uses the same certified mapping.
- Numerical decisions: Weight and angle computation uses the same exact corner formula as single-cube projection; invalid side/offset/overflow inputs throw.
- Approximation: The order-2 truncation matches `projectAutoMovieIrradianceProbe`; no per-cube re-preparation approximation is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareIrradianceProjection` builds weights once and the returned closure reuses them across every cube without re-preparing; changing size or axes requires a new preparation and no hidden cache exists.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.sampleAutoMovieIrradianceVolume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`sampleAutoMovieIrradianceVolume` delegates to `src/internal/film-shading/sampleIrradianceVolume.ts#sampleIrradianceVolume`, trilinearly interpolating the eight probes around a point while dropping invalid probes and renormalizing weights. It clamps points outside the grid to the nearest face and returns zero when no valid probe contributes; it computes no mass or shape.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the RGB irradiance sample at the point is produced.
- Shape construction: No shape is constructed; the grid coordinate comes from `(point - min) / spacing` clamped per axis.
- Spatial queries: The lookup selects the eight surrounding probes directly from the grid indices without scanning other probes.
- Coupling: Probe validity, interpolation weights and renormalization are coupled so invalid probes contribute zero and the rest sum to one.
- Numerical decisions: Coordinate clamping and fractional weights use binary64; nonzero components vanishing or irradiance overflow raise RangeError.
- Approximation: Trilinear interpolation and the order-2 probe representation are the standard approximations defined by the contract; outside points clamp rather than extrapolate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reads the supplied volume and probes directly per call with no cache; it builds no BVH and uses the grid indices directly.

- satisfied: true
