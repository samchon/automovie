# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieIrradianceGrid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns count, pitch and coordinates of a lattice of light probes in a box. `src/internal/film-shading/irradianceGrid.ts` takes the box, the asked pitch and the number of positions that the caller can store. Render's `src/internal/film-compositing/fitProbeGrid.ts` passes the texture limit of its device, and `bakeFilmLightProbes.ts` places a camera at each position and reports a wider pitch. Layer and revision do not enter. A room, a line and a plane in Render's `fitProbeGrid.test.ts` are unrelated inputs.

"autoMovieIrradianceGrid spans exact whole-multiple boxes in X-Y-Z order across scales" in `src/render/AutoMovieGeometryFilmShading.test.ts` covers the public call. These cases have not run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the bounds, the pitch and the limit are read. A rejected pitch builds no position, and the accepted one builds N = XYZ of them.
- Shape construction: Reviewed and applied. X is taken from the first row and Y from the first plane, so a grid of 4 × 2 × 3 needs 9 coordinates in place of 72. No surface is built.
- Spatial queries: Reviewed and inapplicable. Every position is asked for.
- Coupling: Reviewed and applied. The limit couples the three counts by their product. The pitch grows by the greater of 1.05 and the cube root of the excess. An estimate that overflows starts from the longest axis instead, because every admissible pitch has to fit that axis alone. P pitches need 3P counts and no trial grid.
- Numerical decisions: Reviewed and applied. `weldDistance` adds 1e-12 of the steps before they are cut to a whole number, so 0.3 / 0.1 gives three steps and a span of 0.29 gives two. A pitch that rounds back to itself moves to the next binary64 value. The loop ends at the first total within the limit, and the greatest pitch either fits or is refused. Reversed bounds, a pitch of zero, an unsafe count and more than 2³² − 1 positions are refused.
- Approximation: Reviewed and applied. `prepareProbeCoordinate.ts` keeps each position within 0.5% of the pitch. An origin up to 2⁴³ pitches away stays below that by rounding alone. Beyond it an exact sum is rounded once, and an integer comparison refuses a grid that still misses the limit.

Render's `fitProbeGrid.test.ts` compares with a control that builds every candidate grid. The test stage has to add opposite extreme ends, a pitch below one representable step, a subnormal pitch, an infinite pitch and the refusal of 65536 × 65536 × 1.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One bake asks for one grid, and the accepted counts and pitch come back with the positions, so nothing is counted again. The bounds are copied, so a later edit of the request cannot change an earlier grid. A changed bound, pitch or limit needs a new grid, and the restored one gives the first grid again. Nothing is kept across requests.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieIrradianceOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/film-shading/irradianceOf.ts` gives the irradiance in lux that nine colour coefficients describe for one normal. Its evaluator `prepareIrradianceRead.ts` also serves each neighbour in `sampleIrradianceVolume.ts`.

The input is a stored probe, such as the volume that Render's `AutoMovieRenderFilmShading.bakeProbes` returns, and the work is binary64 evaluation of a polynomial in the normal. Geometry owns it with the order and factors of the nine terms, which `sphericalBasis.ts` fixes for writing and reading alike. It needs no scene and no device. Shading pixels with probes stays with Render, whose shader in `src/internal/film-compositing/applyFilmIndirectPatch.ts` evaluates the same terms.

Every probe and every normal follow one rule, and the length of the normal does not matter. A normal without a direction gives black. No light, room or film is named. The cases in `src/render/AutoMovieGeometryFilmShading.test.ts` and `AutoMovieGeometryRender.test.ts` read a uniform surrounding and one that brightens along an axis.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A usable normal reads 27 coefficients. A normal without a direction gives black and reads none.
- Shape construction: Reviewed and inapplicable. The value is a polynomial in the normal.
- Spatial queries: Reviewed and inapplicable. The record is already chosen.
- Coupling: Reviewed and applied. One length and one basis of nine terms serve the three colours, where separate channels would need three of each.
- Numerical decisions: Reviewed and applied. A normal outside the safe range of squares is scaled by a power of two first, so its ratios survive. A component that would vanish by the division is refused instead of dropped.
- Approximation: Reviewed and applied. The nine declared decimal factors are used as they are, with negative lobes. `accumulateIrradiance.ts` adds ordinary products in order and continues with exact fractions from the first product that could overflow or vanish. A value beyond binary64 is refused.

"projectAutoMovieIrradianceProbe, autoMovieIrradianceOf, and sampleAutoMovieIrradianceVolume recover pi * L irradiance and filter invalid probes" and "irradiance rejects non-finite normals before reading coefficients" in `src/render/AutoMovieGeometryFilmShading.test.ts` cover a uniform cube, a normal of length five and unread coefficients. They have not run on the present source, and no independent review has taken place. The test stage has to add separate signed sums, extreme scales, cancellation and subnormal products.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A call owns its result and its workspace. Several records with one normal share the basis through `prepareIrradianceRead.ts`, as the volume reader does. A new normal needs a new basis, and edited coefficients alone need none. Nothing is kept across requests.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieSliceVisibility

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/film-shading/sliceVisibility.ts` integrates how much light reaches a surface between two horizon angles of one slice.

The input is three angles and the length of a projected normal, and the result is a closed integral over them. That is binary64 math, which Geometry owns. Finding the horizons in a depth picture, averaging slices and drawing the occlusion stay with Render, whose function `arc` in `src/internal/film-compositing/FILM_OCCLUSION_SHADERS.ts` evaluates the same integral per pixel.

The angles may come from any surroundings, because the function knows no picture and no scene. Its only limits are the two tangents of the hemisphere about the normal, a geometric property. The cases below ask for open, closed, half open and tilted slices.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A length of zero or two horizons of zero give zero without trigonometry. Otherwise only the angles and the length are read.
- Shape construction: Reviewed and inapplicable. The horizons already stand for the surfaces around the point.
- Spatial queries: Reviewed and inapplicable. The hemisphere limits each angle to the normal plus or minus a right angle, without a search.
- Coupling: Reviewed and applied. Both arcs share the sine and cosine of the normal, so two inner arcs need at most four trigonometric calls in place of six.
- Numerical decisions: Reviewed and applied. For a normal toward the viewer the identity (1 − cos 2h)/4 = sin²(h)/2 avoids the difference of two nearly equal numbers. An open end adds one half without a call.
- Approximation: Reviewed and applied. The closed form is exact up to the rounding of the shared binary64 sine and cosine.

"autoMovieSliceVisibility returns 1 for an unobstructed view-facing slice and 0 when fully occluded" and "tilted visibility matches independent integration up to each clipped horizon" in `src/render/AutoMovieGeometryFilmShading.test.ts` compare with the limits and with two integrals of 8192 panels. They have not run on the present source, and no independent review has taken place. The test stage has to add nearly closed and uneven slices.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The terms of the normal are shared within one slice and nowhere else. A table over two horizons and a tilt would need storage and an error bound to replace four calls. A restored angle gives the first value, because nothing is kept.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieSphericalBasis

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the order, sign and factors of the nine terms that `IAutoMovieIrradianceProbe` stores. `src/internal/film-shading/sphericalBasis.ts` gives them for a unit direction. Every probe that Render bakes is projected on them: `bakeFilmLightProbes.ts` calls the projection, whose `visitProbeDirections.ts` evaluates this function for each texel. `prepareIrradianceRead.ts` reads coefficients in the same order. The terms are a function of the direction alone and serve any light.

"autoMovieSphericalBasis satisfies band-0..2 normalization on cardinal and diagonal directions" in `src/render/AutoMovieGeometryFilmShading.test.ts` covers the public call. It has not run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. All nine terms are asked for, and the direction is already a unit vector, so it is not normalized again.
- Shape construction: Reviewed and inapplicable. Products of the components give the terms.
- Spatial queries: Reviewed and inapplicable. The direction is an argument.
- Coupling: Reviewed and applied. The terms in xy and xz share one product, which leaves 14 multiplications of 15.
- Numerical decisions: Reviewed and inapplicable. No branch depends on a sign.
- Approximation: Reviewed and applied. Six decimals of each factor add at most 1e-6 per term on the unit sphere. The declared factors are used in the projection and in the reading alike.

"fractional probe spans, signed harmonics and distinct trilinear neighbours" compares an uneven direction with the normalized real harmonics, which a wrong order of terms would fail. It has not run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A public call returns an array of its own. The projection writes all texels into one array of nine and copies it only into a retained table. A reader keeps one basis for the neighbours of one point. Nothing is kept across requests.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns turning six pictures of a cube into 27 coefficients and the decision whether the probe is usable. `src/internal/film-shading/projectIrradianceProbe.ts` streams one cube through `prepareIrradianceProjection.ts`. Render's `src/internal/film-compositing/bakeFilmLightProbes.ts` calls it when a grid has one position. Reading the pictures back, packing and lighting stay in Render. A probe is unusable when back faces fill more than half of its solid angle, as Interface and the JSDoc of Render's bake state. The public description in Render's `src/scene/lighting/AutoMovieRenderFilmShading.ts` formerly said a quarter of the texels and is corrected.

The uniform, directional, all-rear and invalid-size cases in `src/render/AutoMovieGeometryFilmShading.test.ts` cover the public call. They have not run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Size and buffers are checked before any angle is computed. Each of 6n² texels gives one flag and three colours, which are 18n² reads in place of the 162n² of a loop over the nine terms outside. Alpha is not read.
- Shape construction: Reviewed and inapplicable. A texel's solid angle is the signed sum of four corner angles.
- Spatial queries: Reviewed and inapplicable. Every texel has a vote, a black one too.
- Coupling: Reviewed and applied. Reflection and transposition leave (h + 1)(h + 2)/2 corners and h(h + 1)/2 centre lengths for h = ceil(n/2), which need (h + 1)² roots in place of (n + 1)² + 6n².
- Numerical decisions: Reviewed and applied. `admitsProbe.ts` adds signed votes per symmetric cell and compares their area with a bound of its rounding. Only a sign within that bound calls `resolveProbeBalance.ts`, which refines whole corner counts until the sign is certain or proves a tie. A tie is usable.
- Approximation: Reviewed and applied. A term with an operand outside 2⁻⁵⁰⁰ to 2⁵⁰⁰ continues all sums as exact fractions, and a coefficient beyond binary64 is refused. Bands zero to two are the declared model of irradiance, and the number of texels is Render's choice.

"irradiance shares the solid angles of the cube and the receiver basis of a volume" counts roots, and "directional cube agrees with separate integration and uses one basis buffer" compares all 27 values with an integral per texel to 1e-12. The test stage has to add majorities for odd and even sizes, ties, one changed flag around half, short buffers and the refined sign.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

For one cube the angles are streamed and dropped, because a table of 54n² numbers would be written and read once. The bake uses this path only for a grid of one position and the prepared one otherwise, so no angle is computed twice for one grid. Votes, coefficients and exact sums belong to the call. Changed pixels or flags are read afresh.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.prepareIrradianceProjection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the angular part of the same projection for many cubes with one set of frames. `src/internal/film-shading/prepareIrradianceProjection.ts` takes the size and six frames and returns a reader of pixels. Render's `bakeFilmLightProbes.ts` prepares it at the first batch of a grid with several positions and reads every position with it, in later batches too. The frames carry no position, so any grid can use it.

The eight and twelve positions of Render's `bakeFilmLightProbes.test.ts` cover the caller. They have not run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Preparation reads the size and the axes and no pixel. A reading takes 18n² colours and 6n² flags.
- Shape construction: Reviewed and inapplicable. One centre ray per texel follows from the frame.
- Spatial queries: Reviewed and inapplicable. Every texel is read in the order of the table.
- Coupling: Reviewed and applied. B cubes need 6n² bases, 54n² weighted terms and (h + 1)² roots once, where B single projections need B times as many. Both need 162Bn² products of colour and weight. The table adds 54n² writes and 54Bn² reads.
- Numerical decisions: Reviewed and applied. Offsets are checked before the table is allocated. Votes are counted afresh for each cube and decided as in the single projection.
- Approximation: Reviewed and applied. The table holds the binary64 products that the stream would compute, and both paths add them by the same function in the same order. Their results are therefore equal bit by bit.

The test stage has to compare both paths on equal frames, pixels and flags. The cited cases compare two prepared strips with each other.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One bake prepares at most one table and reads it once per position. The closure keeps the size, 432n² bytes of terms and 8(h + 1)² bytes of areas, and no camera or pixel. Changed pixels need no new table. Another size, axis or order of faces does. A failed reading leaves the table untouched, because it writes only to its own votes and sums. The table ends with the bake, and nothing spans requests.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.sampleAutoMovieIrradianceVolume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/film-shading/sampleIrradianceVolume.ts` gives the irradiance between the usable probes around a point for one normal.

This is a static query: a stored lattice, a point and a normal give one value. Geometry owns it with the layout of the lattice, which `irradianceGrid.ts` writes in the same order. It needs no scene and no device. Baking the probes and shading pixels with them stay with Render, whose shader in `src/internal/film-compositing/applyFilmIndirectPatch.ts` interpolates the same probes.

A volume, a plane, a line and a single probe follow one rule, at any origin and pitch. A point outside takes the nearest border, and only usable probes count. No place or film is named. The cases below read lattices of one, two and eight probes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A volume without pitch or axes gives black. The first usable probe asks for one basis, and an unusable probe reads no coefficient.
- Shape construction: Reviewed and inapplicable. The lattice gives the cell.
- Spatial queries: Reviewed and applied. The point is clamped to the grid. Each axis with a fraction doubles the neighbours, so a point on a node reads one probe and not eight. They are visited in the order of the shader.
- Coupling: Reviewed and applied. All neighbours share one basis, so V probes need at most 27V reads and one length. One usable probe is returned without a weight.
- Numerical decisions: Reviewed and applied. A coordinate close to a whole step, or weights whose product could vanish, are decided by exact fractions of the point, origin and pitch in `sampleTinyProbeWeights.ts`. A probe with a tiny weight is therefore kept where it is the only usable one.
- Approximation: Reviewed and applied. The weights are renormalized over the usable probes, so the result is a mean of their values. The error of the mean is at most the greatest error of a probe. How well a lattice stands for the light between its probes follows from the authored pitch.

"projectAutoMovieIrradianceProbe, autoMovieIrradianceOf, and sampleAutoMovieIrradianceVolume recover pi * L irradiance and filter invalid probes" and "fractional probe spans, signed harmonics and distinct trilinear neighbours" in `src/render/AutoMovieGeometryFilmShading.test.ts` cover one, no and eight usable probes. They have not run on the present source, and no independent review has taken place. The test stage has to add clamped points, an axis with one probe, nodes and the tiny weights.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The volume belongs to the caller. A lattice needs no index, because the cell follows from a division. One lookup shares one basis among its probes and reads their present values, so an edited probe is seen at once and its undo gives the first value. Nothing is kept across requests.

- satisfied: true
