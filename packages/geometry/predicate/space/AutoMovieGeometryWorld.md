# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.heightfield

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryWorld.heightfield](../../src/space/AutoMovieGeometryWorld.ts) bakes a rectangular world surface through [prepareWorldHeightfield](../../src/internal/world-surface-height/prepareWorldHeightfield.ts). It throws the first finding, using RangeError for an unrepresentable sample count and Error for a field or cell fault. Callback exceptions propagate.

The [public control](../../src/space/AutoMovieGeometryWorld.test.ts#L7) is `src/space/AutoMovieGeometryWorld.test.ts#world heightfield construction bakes a callback into a complete lattice`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Validate lattice dimensions and coordinates before invoking the authored sampler. No model or mass is required.
- Shape construction: Store a row-major lattice and copy the footprint. No faces are emitted.
- Spatial queries: The sampler receives every lattice knot even outside the polygon. Pruning by the polygon would remove data needed by interpolation.
- Coupling: Prepare X and Z axes independently, then visit rows in increasing Z and columns in increasing X.
- Numerical decisions: Reject a collapsed axis before calling the sampler. Preserve the distinction between a count error and a cell error.
- Approximation: Only the stored knots are sampled. No bound between knots follows for an arbitrary callback. Compare the interpolated lattice with its bilinear law.

For C columns and R rows require C × R calls on success, zero on a header failure and k calls for a failure at one-based cell k. Replaying the callback during Q probes adds Q calls. Geometry lacks current order and refusal results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The baked record owns its coordinates and samples. [prepareWorldSurfaceHeight](../../src/internal/world-surface-height/prepareWorldSurfaceHeight.ts) reads this record without invoking the author. Change a knot, undo and compare retained readers with a fresh bake.

- satisfied: false

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareHeightfield

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryWorld.prepareHeightfield](../../src/space/AutoMovieGeometryWorld.ts) returns the surface or structured findings from [prepareWorldHeightfield](../../src/internal/world-surface-height/prepareWorldHeightfield.ts). This entry exposes independent field paths in order and identifies the first unusable sampled cell.

The [public control](../../src/space/AutoMovieGeometryWorld.test.ts#L757) is `src/space/AutoMovieGeometryWorld.test.ts#verifies all 10 World operations for single-pass work bounds, snapshot isolation, seam normal accuracy, and edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Collect independent origin, spacing and count errors before allocation. Invalid axes require no elevation calls, shape builds or mass.
- Shape construction: [writeWorldHeightfieldAxis](../../src/internal/world-surface-height/writeWorldHeightfieldAxis.ts) computes each represented coordinate once. A rectangular array needs no triangulation.
- Spatial queries: Lookup uses lattice indices, with no nearest-point or footprint search during baking.
- Coupling: The callback can mutate its inputs. Snapshot the footprint and coordinates before the first sample and retain row order.
- Numerical decisions: Strictly increasing represented coordinates distinguish a collapsed knot from valid spacing. Refuse an unrepresentable height at the original row and column before invoking the next sample.
- Approximation: Check each stored knot against the callback inputs and values. The sampled lattice defines the represented surface between them.

Expect C + R axis coordinates for a C by R lattice against 2CR in a per-cell reconstruction. The 4 and 8 side-length cases count calls but lack direct axis counts and same-revision results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Retain only the resulting surface after the bake. Check callback mutation, malformed dimensions, an edited height and undo for complete values and ordered findings without replay on prepared probes.

- satisfied: false

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.ramp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryWorld.ramp](../../src/space/AutoMovieGeometryWorld.ts) uses prepareRamp to build a strip for ascending or descending travel and throws its first refusal. The public centreline case checks both the footprint and sampled elevation.

The [public control](../../src/space/AutoMovieGeometryWorld.test.ts#L167) is `src/space/AutoMovieGeometryWorld.test.ts#A ramp's rectangular footprint and plane come from its authored centerline`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read the centreline, width and elevations once per construction. No model, mass or path solve is needed.
- Shape construction: Four offset corners and one plane represent the rectangle without a tessellated slope.
- Spatial queries: No support lookup is needed to place the corners. Compare the returned points at both transverse edges with the intended line.
- Coupling: The checked constructor controls acceptance. The throwing adapter adds no separate geometry calculation.
- Numerical decisions: An unrepresentable span, collapsed width or lost rise must propagate as an exception.
- Approximation: Check endpoint heights and both side heights at each end. Verify the width in the transverse frame independently.

One checked construction suffices against a validate-then-rebuild control with two. Geometry still needs counts and parity on opposite-scale and refused ramps.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call returns a separate strip. Reuse its plane in prepared readers and compare a changed base elevation and undo with fresh output, including the throwing path.

- satisfied: false

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareRamp

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryWorld.prepareRamp](../../src/space/AutoMovieGeometryWorld.ts) derives a rectangular footprint and a plane from a directed centreline, full width, base height and rise. It reports input faults in field order. The [far-origin case](../../src/internal/world-surface-height/prepareWorldGround.test.ts) exercises loss of base elevation.

The [public control](../../src/space/AutoMovieGeometryWorld.test.ts#L580) is `src/space/AutoMovieGeometryWorld.test.ts#prepareGroundSurfaceIndex selects stacked surfaces across axes and returns -1 off-surface; ramp and heightfield reject collapsed and overflowing spans`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Calculate only the span, transverse offset, four corners and grade. Skip plane probes when their prerequisite fails. No shape meshing or mass occurs.
- Shape construction: The perpendicular to the unit centreline sets both offsets. Check projected widths at both ends so a displaced corner cannot silently collapse the strip.
- Spatial queries: Evaluate [planeHeight](../../src/internal/surface-ground/planeHeight.ts) at two centres and four corners directly. No spatial index is justified for six known points.
- Coupling: The same direction determines the slope and offset. Use one scaled norm in place of coordinate squares that can overflow or underflow.
- Numerical decisions: Report lost nonzero grade and overflow separately. Verify nonzero representable width and the stated rise after rounding. No iterative root is needed.
- Approximation: Bound endpoint and rise error by 0.005 times the absolute rise. A horizontal strip requires exact level heights. Check transverse size against the authored width.

For a valid ramp require four output corners, one norm and at most six reference evaluations against per-corner recomputation of direction. Geometry lacks measured counts and independent transverse-error results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All intermediate values belong to one construction. A later reader can retain its plane without rereading the centreline. Rebuild after a changed width or endpoint and compare the findings and values after undo.

- satisfied: false

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.terrain

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryWorld.terrain](../../src/space/AutoMovieGeometryWorld.ts) copies a flat world polygon with its ID, walkability and elevation. The public mutation case changes an input corner after construction.

The [public control](../../src/space/AutoMovieGeometryWorld.test.ts#L668) is `src/space/AutoMovieGeometryWorld.test.ts#refuses NaN ramp heights, builds ground index once across N and 2N surfaces with zero probe rebuilds, and preserves edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only XZ coordinates and scalar height contribute. No mass, model or sampled heightfield is required.
- Shape construction: Preserve all corners in input order. One constant rule describes the surface without faces.
- Spatial queries: Defer containment until a query requests it. There is no nearest-point witness to compute here.
- Coupling: Keep walkability independent of the elevation. The surface is usable by both indexed ground and unrestricted height readers.
- Numerical decisions: Copy represented coordinates directly. No determinant, winding or height comparison is needed.
- Approximation: A constant elevation is its own generating law. Require exact scalar equality at arbitrary plan positions.

For V vertices expect V coordinate copies and one height scalar. A per-vertex height representation stores V heights and a sampled plane adds evaluations. Current allocation counts are missing.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The polygon copy isolates this result from input edits. Compare retained corners and fresh reconstruction after both a polygon edit and a height-only edit, then undo.

- satisfied: false

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSurfaceIndex

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryWorld.prepareGroundSurfaceIndex](../../src/space/AutoMovieGeometryWorld.ts) exposes the original ordinal from [prepareWorldGround](../../src/internal/world-surface-height/prepareWorldGround.ts) or −1 on a miss. Both stacked supports and disjoint tiles use the same selection.

The [public control](../../src/space/AutoMovieGeometryWorld.test.ts#L580) is `src/space/AutoMovieGeometryWorld.test.ts#prepareGroundSurfaceIndex selects stacked surfaces across axes and returns -1 off-surface; ramp and heightfield reject collapsed and overflowing spans`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read footprints and heights. Skip normal evaluation, mesh construction, walkability filtering and mass.
- Shape construction: Copy plan edges and index bounds. No face or support mesh is made.
- Spatial queries: [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts) visits candidate boxes then checks footprints. [preparePlanSearch](../../src/internal/space-footprint/preparePlanSearch.ts) uses the maximum coordinate reach of the world box and probe. [preparePlanRing](../../src/internal/space-footprint/preparePlanRing.ts) applies the same weld rule at the edge. An exhaustive scan on a translated tile must still establish pruning parity.
- Coupling: Apply the optional below cutoff before choosing the highest eligible surface. Equal elevations favor the smaller original index.
- Numerical decisions: Check both sides of the rim and vertical allowance, including equality. A higher ineligible candidate cannot hide a valid lower one.
- Approximation: Use each surface’s authored law at the exact XZ query. There is no interpolated surface identity.

For S disjoint tiles and Q interior probes expect one index and Q containing candidates against SQ exhaustive tests. [Distant tile cases](../../src/internal/world-surface-height/prepareWorldGround.test.ts) need current visit and ordinal results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Keep the search for the lifetime of the reader and rebuild for changed order, polygon or elevation. Check first and later probes, edit and undo against fresh exhaustive ordering.

- satisfied: false

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryWorld.prepareGroundSurface](../../src/space/AutoMovieGeometryWorld.ts) uses the same index as prepareGroundSurfaceIndex and maps it through a snapshot of the ordered references. A miss returns null. Reversing the caller’s list must leave a prior reader intact.

The [public control](../../src/space/AutoMovieGeometryWorld.test.ts#L668) is `src/space/AutoMovieGeometryWorld.test.ts#refuses NaN ramp heights, builds ground index once across N and 2N surfaces with zero probe rebuilds, and preserves edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Keep the original surface references. Do not clone models, compute normals or aggregate mass.
- Shape construction: The selected surface is borrowed without remeshing or rebuilding the lattice.
- Spatial queries: [prepareWorldGround](../../src/internal/world-surface-height/prepareWorldGround.ts) prunes only boxes outside the permitted rim. Compare the selected identity and containment with all eligible originals.
- Coupling: The snapshot and index must use identical ordinals. Equal heights keep the earlier declaration even when traversal order differs.
- Numerical decisions: Use the height reader’s below rule and first-winner tie. No further sign or tolerance selects the object.
- Approximation: The returned reference must compare identical to the winning record. A geometrically similar replacement does not qualify.

Expect one list snapshot and one plan per preparation against Q snapshots and plans for Q fresh calls. The [array edit control](../../src/internal/world-surface-height/prepareWorldGround.test.ts) still needs a current run.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Array edits require a new reader for the new order. Record fields remain borrowed. Compare the original, reversed, emptied and restored array using both old and fresh readers.

- satisfied: false

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundHeight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryWorld.prepareGroundHeight](../../src/space/AutoMovieGeometryWorld.ts) forwards to [prepareReadGroundHeight](../../src/internal/world-surface-height/prepareReadGroundHeight.ts). Formation relief and source queries use the winning elevation or null outside the surfaces.

The [public control](../../src/space/AutoMovieGeometryWorld.test.ts#L282) is `src/space/AutoMovieGeometryWorld.test.ts#prepared world readers sample height rules and select the ground from the height that asks`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only heights affect the result. Skip normal evaluation, member placement, mass and mesh creation.
- Shape construction: Use existing footprints and [prepareGroundRule](../../src/internal/surface-ground/prepareGroundRule.ts). A grid probe reads the contributing knots, without constructing a mesh.
- Spatial queries: [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts) tests overlapping footprints and chooses the highest eligible elevation in declaration tie order. Verify rim hits on translated polygons against exhaustive search.
- Coupling: Use the selected height directly. Re-evaluating the winning rule after finding its index duplicates work.
- Numerical decisions: Respect the below allowance before updating the winner. Verify exact knot and seam decisions with independent represented coordinates.
- Approximation: Constant and planar laws are direct. The lattice uses the selected cell’s bilinear interpolation and clamps beyond either axis.

With H containing candidates expect H height evaluations against H + 1 for index then height on a hit. Geometry lacks current winner, work and boundary comparisons.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One plan and each rule serve all height probes. Compare terrain order and elevation edits, misses and undo with fresh readers. The baked callback must receive zero replay calls.

- satisfied: false

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareGroundSample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryWorld.prepareGroundSample](../../src/space/AutoMovieGeometryWorld.ts) uses [prepareReadGroundSample](../../src/internal/world-surface-height/prepareReadGroundSample.ts) for elevation and upward normal at the same support. Population lean needs the normal even when a different candidate has the same height.

The [public control](../../src/space/AutoMovieGeometryWorld.test.ts#L757) is `src/space/AutoMovieGeometryWorld.test.ts#verifies all 10 World operations for single-pass work bounds, snapshot isolation, seam normal accuracy, and edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare one rule per input surface. The previous sample path prepared every rule once for selection and again for normals. Evaluate normals only on the selected surface. No mass or mesh is required.
- Shape construction: [heightfieldNormal](../../src/internal/surface-ground/heightfieldNormal.ts) derives the two partials from the same cell corners. A clamped coordinate contributes zero slope.
- Spatial queries: Use [prepareWorldGround](../../src/internal/world-surface-height/prepareWorldGround.ts) once. Compare selected height and normal with a complete declaration-order walk, including ties, below cutoffs and misses.
- Coupling: [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts) retains the selected cell or grade from [prepareGroundRule](../../src/internal/surface-ground/prepareGroundRule.ts). Its deferred normal runs once for the winner. A plane uses its selected height. A discontinuity keeps a null normal.
- Numerical decisions: Check clamped axes, seams and opposing extreme rises. A normalized vector alone cannot prove that it came from the right surface.
- Approximation: Compare full orientation with the bilinear gradient and the height with the same cell law. No fitted normal field is introduced.

For S surfaces [prepareWorldGround](../../src/internal/world-surface-height/prepareWorldGround.ts) binds one rule per distinct height declaration through [prepareSurfaceGroundSample](../../src/internal/surface-ground/prepareSurfaceGroundSample.ts) and [shareGroundRules](../../src/internal/environment-runtime/shareGroundRules.ts). [shareWorldSurfaceData](../../src/internal/world-surface-height/shareWorldSurfaceData.ts) reuses polygon identity and assigns each occurrence its own ordinal. One surface index and each nonempty polygon’s [preparePlanRing](../../src/internal/space-footprint/preparePlanRing.ts) serve every probe. Count winning samples and misses separately. The public seam control lacks a same-revision preparation count.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse the same rules for the datum and subsequent samples. Geometry must compare edited lattice data and undo against a fresh reader and show no preparation at either the first or later probes.

- satisfied: false

# src/space/AutoMovieGeometryWorld.ts#AutoMovieGeometryWorld.prepareSurfaceHeight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryWorld.prepareSurfaceHeight](../../src/space/AutoMovieGeometryWorld.ts) reads one known surface’s elevation through [prepareWorldSurfaceHeight](../../src/internal/world-surface-height/prepareWorldSurfaceHeight.ts). It ignores the footprint and below cutoff, including for a lattice extended by clamping.

The [public control](../../src/space/AutoMovieGeometryWorld.test.ts#L282) is `src/space/AutoMovieGeometryWorld.test.ts#prepared world readers sample height rules and select the ground from the height that asks`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare only [prepareSurfaceGround](../../src/internal/surface-ground/prepareSurfaceGround.ts). No polygon lookup, normal, model or mass is requested.
- Shape construction: A scalar height law replaces explicit faces. A heightfield uses row-major samples, a plane uses its coefficients and graded ground uses its declared profile.
- Spatial queries: Skip the entire ground search because the caller fixed the surface. Test a point outside its footprint as well as inside.
- Coupling: [prepareLatticeCell](../../src/internal/surface-ground/prepareLatticeCell.ts) uses the represented knot positions and searches when a nominal estimate selects the wrong cell.
- Numerical decisions: At an exact knot return the stored value. Missing samples contribute zero. Verify adjacent representable probes and collapsed axes separately.
- Approximation: Use nested linear interpolation inside the chosen cell. Clamp outside the domain. No arbitrary callback error bound is implied.

A grid height requires at most four knot reads, one at an exact two-axis knot, against four for unconditional interpolation. Geometry lacks current measured knot counts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Keep the prepared law across probes. A baked callback is never replayed. Reprepare after a rule change, then compare seam, clamp and undo behavior with direct evaluation.

- satisfied: false
