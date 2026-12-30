# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.surface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryVesselContents.IPrepared.surface](../../src/space/AutoMovieGeometryVesselContents.ts) places a plane at the requested share and orientation in [fillVessel](../../src/internal/vessel-contents/fillVessel.ts). Liquids take the supplied up direction directly. Heaped material applies repose.

The [public control](../../src/space/AutoMovieGeometryVesselContents.test.ts#L78) is `src/space/AutoMovieGeometryVesselContents.test.ts#early-returns exact bounds for share 0 and 1 and solves exact cubic volume for a pyramid`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only interior shares need slab coefficients. Empty and full shares use extrema and allocate no new sweep tables. No clipped triangles or tilt table are requested.
- Shape construction: Project the packed vertices and use [sweepVessel](../../src/internal/vessel-contents/sweepVessel.ts) to accumulate the piecewise cubic volume between consecutive heights.
- Spatial queries: Search the monotone reached-volume array and correct a neighbouring slab against [solveVesselSlab](../../src/internal/vessel-contents/solveVesselSlab.ts). No point hierarchy is needed.
- Coupling: Solve the selected cubic inside its bracket. The analytic seed is polished by safeguarded Newton steps with bisection for unresolved residuals.
- Numerical decisions: The Horner residual scale uses three products and three additions. Bisection stops when no represented midpoint remains. A small residual alone need not certify height near a flat derivative.
- Approximation: The polynomial is the closed-mesh volume law between levels. The implemented coefficients and root still have rounding error. Independent thin-slab bounds are missing.

For q successive shares at one orientation there is at most one sweep instead of q sweeps. Each query searches levels and may correct adjacent slabs. The pyramid case supplies an independent cube-root law. Total work and near-flat error remain unobserved.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[fillVessel](../../src/internal/vessel-contents/fillVessel.ts) retains one orientation reader per prepared room. A changed up vector or repose replaces it. The reader owns [one immutable normal per orientation](../../src/internal/vessel-contents/fillVessel.test.ts#L166), shared by all its shares. It retains only projected heights until an interior share needs the sweep arrays. Alternating orientations and undo counts remain unverified.

- satisfied: false

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryVesselContents.IPrepared.cut](../../src/space/AutoMovieGeometryVesselContents.ts) clips the prepared vessel at an explicit plane via [cutBelow](../../src/internal/vessel-contents/cutBelow.ts). A filling surface or a separately supplied plane uses the same cut.

The [public control](../../src/space/AutoMovieGeometryVesselContents.test.ts#L26) is `src/space/AutoMovieGeometryVesselContents.test.ts#its surface stays level and the amount stays the same while the vessel tilts`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Cutting does not solve for a fill height or prepare a tilt table. The requested results are wall and lid triangles.
- Shape construction: Completely dry triangles disappear, submerged ones retain winding and crossing triangles produce a clipped polygon and a cut edge.
- Spatial queries: The signed plane offset of each corner classifies the face. No approximate box pruning or nearest point lookup intervenes.
- Coupling: Each clipped edge connects the side walls to the lid. [cutVesselLid](../../src/internal/vessel-contents/cutVesselLid.ts) chooses a projection by the dominant component of the normal and preserves its winding. [fillVessel](../../src/internal/vessel-contents/fillVessel.ts) maps both back from the same scaled coordinates.
- Numerical decisions: Strictly negative offsets count as submerged. Interpolating from the outside on both incident faces gives the same crossing. [orient2d](../../src/internal/binary64/orient2d.ts) tests every directed edge against the fan centre. Coplanar and near-zero signs still need an independent exact control.
- Approximation: An edge that excludes the fan centre sends the projected borders to [triangulatePlanarGraph](../../src/internal/planar-triangulation/triangulatePlanarGraph.ts). Its parity fill supports holes and disconnected sections. Rounding can affect nearly coincident intersections. Independent section coverage remains unobserved.

With V packed vertices and F faces there are V plane offsets instead of 3F, and at most two wall triangles per face. An admissible fan costs one triangle per cut edge. Fully submerged faces bypass intersection work. Counts, shared seam witnesses and output volumes remain unobserved.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Packed vertices and wound ordinals serve every cut. A room reuses the lip reader’s scratch array and overwrites all offsets before clipping. New planes change clipping but require no source repacking. A changed room needs fresh packing. Retained and fresh cuts have no independent undo comparison.

- satisfied: false

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.holds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryVesselContents.IPrepared.holds](../../src/space/AutoMovieGeometryVesselContents.ts) asks what fraction fits below the lip at a stated orientation. [fillVessel](../../src/internal/vessel-contents/fillVessel.ts) uses the same capacity query alone and while preparing tilt rows.

The [public control](../../src/space/AutoMovieGeometryVesselContents.test.ts#L155) is `src/space/AutoMovieGeometryVesselContents.test.ts#reuses prepared vessel, cached surface orientation sweep and 5-degree tilt table across probes with edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: No surface solve, clipping output or sweep is needed for a known lip. Empty rooms return zero.
- Shape construction: The prepared projected area vectors and [meanTriangleDepth](../../src/internal/vessel-contents/meanTriangleDepth.ts) give a signed prism contribution without creating cut faces.
- Spatial queries: A vertex depth range wholly on one side gives zero or one. Mixed cases examine face depth signs and skip dry faces.
- Coupling: The normal and lip determine the plane directly. Divide the sum of signed contributions by the prepared volume.
- Numerical decisions: The scaled plane is normalized in room coordinates and the resulting share is clamped to the unit interval. Cancellation near the lip lacks exact sign counts.
- Approximation: The input room is assumed closed. The returned fraction represents the mesh. An error bound against a separately clipped volume remains outstanding.

For V distinct vertices and F faces, V depth evaluations replace 3F projections. Extreme lip planes use zero triangle contributions. Actual work and boundary fractions need independent measurements.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One scratch depth array belongs to the prepared room. Each direction overwrites every live entry. Neither later probes nor tilt rows reread authored positions. Edited rooms and undo still need fresh equivalence evidence.

- satisfied: false

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.tilts

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryVesselContents.IPrepared.tilts](../../src/space/AutoMovieGeometryVesselContents.ts) prepares the requested five-degree spill table in [fillVessel](../../src/internal/vessel-contents/fillVessel.ts) for a given turn axis and lip. Any fill share can query that table.

The [public control](../../src/space/AutoMovieGeometryVesselContents.test.ts#L55) is `src/space/AutoMovieGeometryVesselContents.test.ts#a tilt gives away what no longer stands below the lip`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Empty rooms skip the table. Other rooms evaluate capacities only, without preparing a cut or a fill sweep.
- Shape construction: The table is scalar. No intermediate mesh is materialized for a tilt.
- Spatial queries: The first strictly lower capacity must be a new minimum. A binary search on those minima preserves the earliest crossing even if capacity rises later.
- Coupling: The turning axis and gravity fix each direction. Interpolate against the previous original row, not the previous minimum.
- Numerical decisions: The three cardinal rows are explicit. Mirrored rows negate cosine and retain sine. A strict comparison preserves ties.
- Approximation: Five degrees is the public table spacing. Without a bound on capacity between rows, interpolation cannot establish a continuous first spill.

A nonempty room uses 37 capacity rows and 17 joint trigonometric evaluations. A probe costs at most six comparisons against running minima instead of scanning all 37 rows. Direct-table and intermediate-angle comparisons remain unobserved.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One table belongs to the given axis, lip and prepared room. Share edits reuse it, while axis or lip edits require a new table. No probe rebuild or undo count is independently recorded.

- satisfied: false

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryVesselContents.prepare](../../src/space/AutoMovieGeometryVesselContents.ts) packs a closed room in [fillVessel](../../src/internal/vessel-contents/fillVessel.ts) for liquid or granular contents. Volume and the shared prepared query data belong to Geometry.

The [public control](../../src/space/AutoMovieGeometryVesselContents.test.ts#L41) is `src/space/AutoMovieGeometryVesselContents.test.ts#a room that is seen from inside is the same room`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only referenced vertices are copied. Height sweeps, hold depths and tilt tables are deferred to demand. No mass calculation is involved.
- Shape construction: Face area vectors and signed full-depth prisms are calculated together. Reverse orientation flips both the packed triangle order and its area vector.
- Spatial queries: The source-index map assigns each referenced vertex one slot. No spatial search or geometric welding is implied.
- Coupling: The highest packed Y bounds every prism. The volume sign gives the winding for subsequent cuts, holds and sweeps.
- Numerical decisions: Extreme axes use binary scales and the total volume restores their combined exponent. Near-cancelling signed volume still needs an independent sign comparison.
- Approximation: This is a closed triangle room. No fitter or contour repair estimates missing geometry.

For V referenced vertices and F faces, packing reads 3V coordinates and 3F indices. One cross product per triangle serves both volume and later queries instead of a second area pass. Independent volume, winding and work comparisons remain outstanding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[fillVessel](../../src/internal/vessel-contents/fillVessel.ts) owns the packed room for all four methods. Source coordinate or connectivity edits need fresh preparation. Changing only the fill share reuses it. Independent edit and undo parity remains pending.

- satisfied: false

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.stream

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryVesselContents.stream](../../src/space/AutoMovieGeometryVesselContents.ts) samples a ballistic centreline and continuity radius in [throwStream](../../src/internal/vessel-contents/throwStream.ts). Downward pours and upward launches share the same fall-distance rule.

The [public control](../../src/space/AutoMovieGeometryVesselContents.test.ts#L104) is `src/space/AutoMovieGeometryVesselContents.test.ts#stream derives sample count from chordError, caps stagnation radius via maxRadius, and returns empty on zero gravity or non-positive falls`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Nonpositive flow or fall and zero gravity return no stations. No vessel construction or simulation is requested.
- Shape construction: Uniform stations follow the quadratic trajectory. A radius derives from flow and speed with a supplied cap or the default speed floor.
- Spatial queries: This is direct evaluation. There is no collision or nearest-geometry query.
- Coupling: The positive flight time determines station spacing. Radius depends on velocity there and does not feed back into the trajectory.
- Numerical decisions: The quadratic chooses a cancellation-resistant branch. [streamSegments](../../src/internal/vessel-contents/streamSegments.ts) handles ambiguous segment counts and transverse displacement for upward launches.
- Approximation: Chord sagitta is |g|T²/(8N²). A cap of 1024 segments may leave the requested error unmet. Radius interpolation has no separate guarantee.

N segments require N+1 stations. For a unit fall from rest, tolerances 1/64 and 1/1024 require 4 and 16 segments respectively. The public control and a worst-case cap comparison remain unobserved.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Flight time, direction, radius factor and default speed root are shared by the station loop. New stream parameters require direct recalculation. There is no retained index or mass-dependent shape to invalidate.

- satisfied: false
