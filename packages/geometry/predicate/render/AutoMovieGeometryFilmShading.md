# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieIrradianceGrid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The package root and `src/render/index.ts` expose the lattice constructor in `src/render/AutoMovieGeometryFilmShading.ts`. Render's `src/internal/film-compositing/fitProbeGrid.ts` forwards a box and a row limit. Geometry's `src/internal/film-shading/irradianceGrid.ts` owns the count, pitch and coordinates. Render's `bakeFilmLightProbes.ts` owns the texture limit, coarsening warning and camera placement. Layer and revision are irrelevant to the lattice. The regular room, line and plane controls in Render's `fitProbeGrid.test.ts` exercise different dimensionalities. No run covers this revision.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the six bounds, pitch and limit enter the calculation. Each rejected pitch builds zero position triples. The accepted pitch builds N = XYZ triples in X-fastest order. No shape builds, mass aggregations or surface queries occur even if the scene changes.
- Shape construction: Reuse X from the first row and Y from the first plane. A 4 × 2 × 3 grid needs X + Y + Z = 9 coordinate evaluations instead of 3N = 72. Each tuple retains independent storage. Faces, seams and trims have no role in a point lattice.
- Spatial queries: Enumeration visits every requested position. An index cannot remove a node. `probeSteps.ts` halves the displacement operands and pitch together when direct subtraction overflows.
- Coupling: The capacity couples the three axis counts through their product. For finite overshoots multiply pitch by the larger of 1.05 and the cube root of total divided by capacity, preserving Render's rule for thin volumes. An infinite estimate instead starts from the largest axis span divided by capacity. Every admissible pitch must accommodate that axis alone. A rounded stall advances one binary64 value. The greatest pitch either fits or fails. For P pitches the constructor evaluates 3P counts instead of 3(P + 1) with a separate final count, and allocates N tuples instead of the sum over P fully materialized grids.
- Numerical decisions: `weldDistance(steps)` adds 1e-12 of the step count before flooring, as specified by `IAutoMovieFilmShading.IProbes` at the fitted pitch. Reversed bounds, nonpositive pitch, invalid capacity, unsafe final counts and a final array longer than 2³² − 1 fail. No orientation predicate applies. The relative allowance reconciles 0.3 / 0.1 with three steps. The shorter 0.29 span stays at two.
- Approximation: `prepareProbeCoordinate.ts` uses the requested or widened pitch as the local feature size. With an origin at most 2⁴³ pitches away, the per-axis translation error is below (2⁴³ + 2³⁴) times binary64 epsilon in pitches, including an index below 2³². The Euclidean bound is below 0.5%. Beyond this range exact dyadic translation rounds once. The Cartesian product contains the three worst axis residuals together, so the integer check compares 40000 times their squared sum with the squared pitch. A larger miss cannot be repaired by a different rounding and raises a range error.

Geometry's `src/render/AutoMovieGeometryFilmShading.test.ts` checks tuple order and fractional steps. Render's `fitProbeGrid.test.ts` compares with materializing every candidate. Opposite extreme endpoints, a translated pitch smaller than one representable step, a unit span with the minimum subnormal pitch and three available positions, a subnormal pitch stall and a 65536 × 65536 × 1 refusal still need independent controls. The work counts are derived, with no observed current result.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The fitter previously recomputed the final lattice count in Geometry. The new delegation keeps that count and the accepted pitch together. Only the returned grid survives. A new request snapshots coordinates, so edits to the input cannot mutate an earlier grid. The public pitch edit and undo case needs a fresh comparison, as do changes to one bound, the capacity, layer and revision. Render must count actual builds for retained and invalidated bakes. The existing getter on the lower X coordinate does not measure those builds.

- satisfied: false

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieIrradianceOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Through `src/index.ts` and `src/render/index.ts`, the public function delegates to `src/internal/film-shading/irradianceOf.ts`. Its `prepareIrradianceRead.ts` evaluator serves a direct coefficient record and each valid neighbour in `sampleIrradianceVolume.ts`. The result is signed RGB irradiance in lux. Validity filtering belongs to the volume reader. Render independently evaluates the same basis in `src/internal/film-compositing/applyFilmIndirectPatch.ts`. Geometry's `src/render/AutoMovieGeometryFilmShading.test.ts` includes a length-five normal and a uniform cube. Their current results are unknown.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A usable direction requires 27 coefficient loads. A zero or nonfinite direction returns black with zero loads. An unrepresentable direction ratio fails before coefficient demand. The calculation reads no flags, shapes, mass properties or material parameters.
- Shape construction: Lux comes from a polynomial, so no surface or faces are built. A sky cube is an earlier input to projection, never rebuilt by this evaluator.
- Spatial queries: The supplied record is already selected. There are no tree visits, candidate ties or geometric witnesses.
- Coupling: One norm and one nine-term basis serve the RGB sums. Three independent channel evaluations would require three norms, three bases and 27 basis loads. The shared loop loads nine basis entries and preserves each channel's addition order.
- Numerical decisions: `vectors/vector3/extremeScale.ts` determines whether the largest magnitude is outside [2⁻⁵¹¹, 2⁵¹¹]. Small vectors are shifted up by 2¹⁰²². Large vectors are halved before `hypotBinary64`, so the length fits and a component such as 2⁻²⁰⁰ beside 2⁵¹² retains its ratio 2⁻⁷¹². The former common downshift erased it. A nonzero component that vanishes after normalization now raises a range error. Two minimum subnormals no longer divide by a norm rounded to one component. Infinite scale and a length that does not qualify as positive produce black. No exact geometric predicate is required.
- Approximation: The nine declared decimal terms are evaluated directly, including negative lobes. With absolute basis error δ the input contribution per channel is at most δ times the sum of its absolute coefficients before dot-product rounding. This excludes radiance truncation and conversion to shader floats.

`accumulateIrradiance.ts` keeps ordinary products and sums in order. Nine terms of magnitude at most one sixteenth of the maximum double fit. A larger product or a nonzero product entering the subnormal range switches the remaining terms to exact fractions with a single final rounding. This preserves cancellation after an otherwise overflowing partial sum. A final unrepresentable channel throws. The public unread-coefficient case requires zero reads for zero and unusable directions. Geometry needs independent signed sums for axis and diagonal directions, extreme rescalings, cancellation and subnormal products. No timing or accuracy gain is established.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The direct call owns a new RGB tuple. The volume caller provides one workspace for several probes with the same normal. No function retains scratch or a record across requests. A new direction requires a new basis. Editing coefficients alone must change the corresponding sum without changing the direction calculation inside one sample. Geometry still needs measured basis counts, independent results after edits and undo, and checks for nested coefficient reads.

- satisfied: false

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieSliceVisibility

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The render barrel and package root expose `src/render/AutoMovieGeometryFilmShading.ts` over `src/internal/film-shading/sliceVisibility.ts`. The CPU integral accepts a projected normal angle, its length and two horizon angles. The corresponding Render function `arc` in `src/internal/film-compositing/FILM_OCCLUSION_SHADERS.ts` receives samples from the screen-space pass. Drawing, horizon search and attenuation stay in Render. The open, closed and tilted cases in `src/render/AutoMovieGeometryFilmShading.test.ts` have no current run.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Zero length or two zero horizons return zero without trigonometry. The other branches need only the supplied angles and length. Geometry builds no occluder shape and aggregates no mass.
- Shape construction: Each clipped horizon determines an integration endpoint. Generating faces would repeat the upstream depth calculation.
- Spatial queries: The visible hemisphere restricts the lower and upper angles to n − π/2 and n + π/2. This analytic domain needs no ray search or distance predicate.
- Coupling: Both arcs share sin n and cos n. A tangent contributes (cos n + h sin n)/2 before multiplying by length. Two tangents reduce to cos n + n sin n. That branch uses two trigonometric calls for tilted normals. Two interior arcs use at most four instead of six with independent normal evaluation.
- Numerical decisions: At n = 0 the identity (1 − cos 2h)/4 = sin²(h)/2 avoids subtracting nearly equal terms. Open endpoints contribute one half each with no sine. Zero endpoints contribute nothing. No exact orientation test is needed.
- Approximation: The closed form uses `sinBinary64` and `cosBinary64` directly. The public tilted test compares n = −0.65 and 0.4 against two 8192-panel midpoint integrals with a 1e-8 limit. That comparison cannot certify the entire angular domain or float shader error.

Geometry needs current integral and operation counts for the zero, tangent, near-closed and asymmetric cases. The test's count of magnitude visits is specific to the two tilted inputs. It supplies no count for the view-facing identity.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The two endpoints share only normal terms local to this slice. A table of horizon pairs would need independent entries for both clipped angles and a tolerance argument. Direct evaluation avoids that storage and any cross-request state. Changing one horizon or the projected length and undoing it must agree with a fresh integral. Shader agreement and these edit controls remain unverified.

- satisfied: false

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieSphericalBasis

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The root and `src/render/index.ts` expose the wrapper around `src/internal/film-shading/sphericalBasis.ts`. It takes a unit direction and returns the signed terms specified by `IAutoMovieIrradianceProbe`. Both `visitProbeDirections.ts` and `prepareIrradianceRead.ts` use this order. Render's `src/internal/film-compositing/applyFilmIndirectPatch.ts` has its own GLSL expression. Geometry's `src/render/AutoMovieGeometryFilmShading.test.ts` includes axis, diagonal and asymmetric signed inputs. No result covers this revision.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The caller asks for all nine terms of bands zero through two and supplies a unit direction. No second normalization, geometry build or mass calculation is required.
- Shape construction: Products of three components determine the nine outputs directly. Tessellating the sphere would introduce vertices and interpolation error.
- Spatial queries: The direction is an argument to the polynomial. No spatial index, face ordering or distance witness is involved.
- Coupling: The xy and xz terms share 1.092548 x, reducing the multiplication count from 15 to 14 per direction at unchanged operation order. There is no system of unknowns.
- Numerical decisions: Axis zeros and signed components follow the same products. No predicate chooses a face or changes sign across a hemisphere.
- Approximation: On the unit sphere, linear factors and x² − y² have magnitude at most one, mixed products at most one half and 3z² − 1 at most two. Rounding the normalizations to six decimals therefore contributes at most 1e-6 per entry before arithmetic rounding. The declared coefficients are used directly throughout the domain.

The signed control compares (−2, 3, −6)/7 with the normalized real harmonics. The 9/(4π) squared-norm invariant alone would miss an entry permutation. Current error and work comparisons against separately expanded terms are missing.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A public call allocates an independent nine-element array. A direction traversal overwrites the same nine slots before weighting each texel. The prepared projector copies those values to its own table before the next write. A receiver keeps its basis only while reading that direction's neighbours. The directional cube test counts arrays on the single-cube path for sides four and eight. Geometry needs a current run and evidence for independent public arrays, direction edits, undo and repeated prepared reads.

- satisfied: false

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The root export delegates through `src/render/AutoMovieGeometryFilmShading.ts` and `src/internal/film-shading/projectIrradianceProbe.ts` to the streaming branch of `prepareIrradianceProjection.ts`. Render's `src/internal/film-compositing/bakeFilmLightProbes.ts` uses it for one position. Geometry converts six oriented readbacks to 27 convolved coefficients and a validity flag. Render owns readback, texture packing and illumination. `IAutoMovieIrradianceProbe.valid`, `IAutoMovieFilmShading.IProbes` and the bake now agree on a strict majority by solid angle. At side one, two or three rear faces remain valid and four are invalid. The public uniform, directional, all-rear and invalid-size cases in `src/render/AutoMovieGeometryFilmShading.test.ts` have no current result.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The stream checks positive safe side n, addressable RGBA offsets, six frames and six sufficiently long pairs of buffers before angular work. Each of 6n² texels supplies one flag and three RGB values. Loading RGB inside each of nine band terms would read 162n² samples instead of 18n². Alpha is unused. Invalid probes still return coefficients. No shape or mass is requested.
- Shape construction: `visitProbeDirections.ts` combines forward, right and up with each centre coordinate. A texel's weight is the signed sum of four corner angles on a unit-distance face. No mesh, join or trim is constructed.
- Spatial queries: Every face is traversed in submission order and every texel in row order. Black radiance cannot exclude a back-face vote. There is no spatial pruning or witness tie.
- Coupling: With h = ceil(n/2), reflection and transposition leave (h+1)(h+2)/2 distinct corner evaluations and h(h+1)/2 centre lengths. This needs (h+1)² roots instead of (n+1)² + 6n² for a full corner table and one length per texel. The h signed centre divisions replace one horizontal division per texel and one vertical division per row. `LOBE.ts` supplies π, 2π/3 and π/4 after all sums.
- Numerical decisions: `admitsProbe.ts` combines at most 24 signed flags per reflected slot and 48 after transposition, within Int8. Equal front and rear contributions cancel exactly. A common sign needs no angular comparison. For T opposing nonzero balances and V absolute votes the filter uses (96 + 4T) εV. Each atan2 corner allows 16ε for coordinates, the root and the angle, with 32ε more per cell for the three sums. The accumulation allowance uses T ≤ 2⁴⁹ and area ≤ 2π/3. Only an unresolved comparison calls `resolveProbeBalance.ts` once. A zero balance is valid.
- Approximation: The previous exact sum of rounded cell areas did not certify the mathematical majority. Refinement now collects signed integer corner multiplicities. The squared tangent is at most 1/3, so each truncated fixed-point odd power is low by less than 3/2 units. Each term allows three units and the alternating tail two. Precision doubles until the interval excludes zero or the exact quadratic-field products prove a tie. Centre radiance and the order-two basis still approximate a continuous environment. No bound on arbitrary scene truncation is implied.

The stream and table share the accumulation in `prepareIrradianceProjection.ts`. With fewer than 2⁵⁴ texels and weights bounded by 2π/3, radiances up to 2⁵⁰⁰ leave room for the final factor π. Nonzero factors of at least 2⁻⁵⁰⁰ have a normal product. An exceptional operand moves the 27 accumulated prefixes and all subsequent products to fractions through band convolution. A final overflow is refused. Subnormal and cancelling inputs need independent comparisons against the declared weighted sums.

The directional control compares all 27 values with a per-texel integral to 1e-12, but shares the public basis. Geometry still needs independent majority controls for odd and even sides, symmetric and mixed ties, a changed flag on either side of half, malformed buffers and the refinement path. Render's `createFilmProbeTexture.test.ts` checks packing rather than the majority calculation. No current results support a gain.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The stream discards a corner table of 8(h+1)² bytes, reciprocal lengths of 8h² bytes, n centre values of eight bytes and h² bytes of votes. It reuses one nine-entry vector and scales the 27 output entries in place. There is no retained 54n²-entry directional table for one cube. Integer vote refinement allocates only for an uncertain vote. Exceptional RGB products independently require 27 fraction accumulators. The four- and eight-side root and allocation controls need current runs, including nested calls, isolated flag and RGB edits, restoration and equivalence to the prepared reader.

- satisfied: false

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.prepareIrradianceProjection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The root and render barrel expose `src/render/AutoMovieGeometryFilmShading.ts` over `src/internal/film-shading/prepareIrradianceProjection.ts`. Render's `src/internal/film-compositing/bakeFilmLightProbes.ts` prepares once when it records the six camera frames of a multi-position grid. It supplies the updated readback buffers at every position, including later batches. The Geometry reader owns only the angular transform and validity calculation. The public direct cases in `src/render/AutoMovieGeometryFilmShading.test.ts` and Render's strip cases in `bakeFilmLightProbes.test.ts` have no current run or independent prepared API result.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Preparation reads n and the six ordered triples of axes. It calls `visitProbeDirections.ts` without reading a colour or flag. Each evaluation checks six buffer pairs before reading exactly 18n² colour values and 6n² flags. No geometry or mass calculation depends on the readbacks.
- Shape construction: A fixed camera frame gives one centre ray per texel. The weighted basis for that ray applies to any radiance and flag pattern in the same frame. There are no faces to tessellate or simplify beyond the supplied sampling grid.
- Spatial queries: Contiguous nine-entry blocks follow face, row and column order. Every texel is consumed even if its mask or radiance differs from the preceding cube. No search tree or visibility exclusion is introduced.
- Coupling: For B > 1 cubes at side n and h = ceil(n/2), preparation computes 6n² bases, 54n² basis-area products and (h+1)² roots. B direct calls require B times each count. Both paths still perform 162Bn² RGB products and 27B band scalings. The table adds 54n² stores and 54Bn² reads. These estimates do not measure total cost.
- Numerical decisions: Safe RGBA and table offsets are checked before allocation. `admitsProbe.ts` reads a fresh Int8 balance per evaluation. Even when every RGB value matches, mask changes re-enter the signed-area filter. Only an uncertain sign needs the integer corner evaluation in `resolveProbeBalance.ts`. A strict rear majority alone invalidates the result.
- Approximation: The table stores binary64 products before the same accumulation used by the stream. Both paths use the same face and RGB order, including fractional accumulation after an exceptional operand. These work counts describe ordinary buffers. The equivalence target is bitwise for all 27 coefficients and exact for validity and buffer refusals. Float texture conversion occurs later in Render.

The eight-position and uneven twelve-position cases in Render's `bakeFilmLightProbes.test.ts` compare strip widths. Both sides now use a prepared projection. An independent streaming control on identical frames, pixel buffers and flags is still needed. Geometry must measure total work, precision and peak storage before claiming a saving.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The earlier bake rebuilt the angular data for every position. The prepared closure now retains only side, 432n² bytes of weighted terms and 8(h+1)² bytes of cell areas, excluding object headers. Centre coordinates, inverse lengths, basis workspace and camera objects are released after preparation. The h² vote bytes and 27 result numbers belong to each read, including nested reads. Fraction accumulators for an extreme read are private to that cube. A new side, axis or face order requires a new preparation. Replacing or editing pixels requires none. The first and later reads, a failed buffer read followed by a good one, nested reads, undo and a second bake still need observed counts. No Geometry store spans requests.

- satisfied: false

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.sampleAutoMovieIrradianceVolume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The public wrapper in `src/render/AutoMovieGeometryFilmShading.ts` is re-exported through the render barrel and package root. `src/internal/film-shading/sampleIrradianceVolume.ts` reads a supplied volume, world point and normal. Render's `src/internal/film-compositing/applyFilmIndirectPatch.ts` independently implements the probe term over a float texture, then applies material response. Geometry's `src/render/AutoMovieGeometryFilmShading.test.ts` covers one, zero and eight surviving neighbours. There is no current result for these controls or shader agreement.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Nonpositive pitch or empty axes give black. The first valid contributor demands one normal and basis. Invalid probes demand no coefficients, and a refused direction stops before any coefficient read. Halving a large normal before the scaled norm preserves small representable ratios. There are no shape builds, mass calculations or new probe bakes.
- Shape construction: The supplied lattice fixes the interpolation cells. No faces or supporting geometry are generated at a receiver.
- Spatial queries: Clamp to the grid and enumerate the support in the shader's order, with X changing fastest. Each of d fractional axes doubles the support. A lattice node reads one address instead of eight, with no zero-weight duplicates on singleton axes. Points outside use the nearest boundary. No approximate tree pruning is needed.
- Coupling: The valid corners share one `prepareIrradianceRead.ts` closure and three scratch values. For V contributors there are at most 27V coefficient reads and one norm instead of V norms. The ordinary path retains at most eight pairs of probe references and weights so it can normalize before multiplying RGB. A single contributor returns directly, avoiding three products and divisions and loss of small channel values.
- Numerical decisions: `probeSteps.ts` rescales overflowing displacements. Three factors at least 2⁻³⁴⁰ give a normal product. Smaller coordinates or uncertain support within two epsilon times the coordinate of an integer select `sampleTinyProbeWeights.ts`. The latter bound covers rounding the displacement and division. `exactNode` avoids refinement when the offset and recovered smaller operand prove equality. Otherwise exact rational steps from the original point, origin and pitch decide the neighbours. Axis denominators cancel from the weighted mean, so no tiny positive weight is discarded.
- Approximation: Renormalization gives a convex combination. The largest absolute input error bounds the error in the exact weighted mean. The ordinary path adds product, sum and division rounding. `accumulateIrradiance.ts` preserves remaining terms as fractions when a normalized product could vanish or a partial sum overflow. The rational support path rounds the mean of the evaluated RGB values once. Neither result bounds the rendered float path or interpolation error relative to unsampled radiance.

The independent constant-band corner case expects 0.282095 times (0.125, 0.375, 0.75) within 1e-14. Geometry needs an explicit eight-corner control with clamping, a collapsed axis, lattice nodes, invalid masks, a product below binary64 range and an underflowing step quotient. For point X = 1, origin X = 2⁻⁶⁰ and pitch 1, the rounded subtraction formerly dropped the lower probe even when it was the only valid one. The rational support control must recover it. Normal counts and cost of the exact path have no observed result.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The volume belongs to the caller. Every lookup reads current validity and coefficients and builds no spatial index. The direct node returns its own RGB tuple. Both interpolation paths use one receiver basis and private workspace without sharing across requests. The repeated-probe root count case needs current results, as do fresh comparisons after point, pitch, direction, validity and coefficient edits and undo.

- satisfied: false
