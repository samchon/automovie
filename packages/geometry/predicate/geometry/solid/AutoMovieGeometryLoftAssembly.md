# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.carry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.carry](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts), through [carryLoftSkinNet.ts](../../../src/internal/loft-net/carryLoftSkinNet.ts), relocates an existing skin net on edited lofts while retaining its indices. The public wrapper checks reflection, layout and winding before consuming saved bindings.

[AutoMovieGeometryLoftAssembly.net.test.ts](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts) covers resizing, added joins, missing contacts and early incompatibility. Compare the complete ordered diagnostics and source witnesses.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#a net is carried to parts of another size with another number of sketches, across a plane anywhere` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#a changed tree, frame or winding is refused before reading saved vertices`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An incompatible plane or layout prevents composition. A winding change prevents transport. A compatible edit projects the saved vertices without constructing a new contour mesh or computing mass.
- Shape construction: Keep owner and crossing identities through transport. Report turned triangles, pressed vertices, residual, lost and newly meeting parts.
- Spatial queries: findAddedLoftJoins uses the saved and current geometry. Compare all witnesses with a fresh search, including joins outside the original net.
- Coupling: Projection and join detection must see the same shared holds and folds. Restore positions and directions from the symmetry frame separately.
- Numerical decisions: Check incompatibility order, malformed trace length and the worst residual vertex against independent chart evaluations.
- Approximation: A transported surface can lose a crossing. Compare the displaced surface with the drawing law and inspect lostCrossings even if positional residuals are small.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse one net across edits with compatible layout. One composition serves projection and contact comparisons. Count unique sketch builds for repeated placements and compare every edit and undo with a new transport.

- satisfied: false

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.mesh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.mesh](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts), through [prepareLoftSolid.ts](../../../src/internal/loft-solid/prepareLoftSolid.ts), meshes the ordered composition of placed sketches, optionally in a symmetry frame. A lone unmirrored occurrence can use its grid directly.

[AutoMovieGeometryLoftAssembly.test.ts](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts) covers closed rings, reflected parts, contact and joins. The earlier selected run predates the fallback change.

Related assertions appear in `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#meshes one closed loft within the deviation it is asked for` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#uses grid fast path for single-part mesh and prepareNet, transforms mirrored meshes in place, and matches fresh across edit and undo`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The light grid callback uses one cubic sampling pass whether accepted or refused. Acceptance needs zero loft distance hierarchies. Rejection needs one. No mass aggregation is requested.
- Shape construction: meshLoftGrid measures omitted samples against chords and checks closure, orientation and self-contact. On refusal contourLoftComposition draws the shared skin. Preserve winding under reflection.
- Spatial queries: Compare the grid self-contact decision with a full face walk. Check mirrored witnesses after leaving the view frame. Include touching and separated surfaces.
- Coupling: A repeated sketch is prepared once and placed by its frames. Union and difference stay in authored order. The symmetric branch contours one side and reflects it.
- Numerical decisions: Check the detail cutoff against the grid diagonal, face orientation after placement and ordered turned or crumb diagnostics. Count near-degenerate decisions independently.
- Approximation: Measure final deviation against the generating curves including seams, tips and trimmed regions. A zero contour count identifies a branch without proving geometric fidelity.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The former rejected-grid path fitted the curves twice. The callback retains one sampled grid and prepares the hierarchy from it on demand. Require one sampling per sketch on rejection and compare fresh and restored mirrored assemblies including indices.

- satisfied: false

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.prepareDistance](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts), through [readLoftSolid.ts](../../../src/internal/loft-solid/readLoftSolid.ts), prepares signed distance to a sketch or a composed tree. A bare solid uses its local frame. Tree readings enter the optional mirror frame and combine shared skins.

[AutoMovieGeometryLoftAssembly.test.ts](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts) covers inside and outside probes and a shared sphere sketch. Compare distance to radius subtraction and edited trees to fresh preparation.

Related assertions appear in `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#builds one distance loft per shared sketch across placements and retained probes`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Build one solid per distinct sketch. A scalar request skips contour generation, section retention and mass work.
- Shape construction: The sampled loft and its normals determine the local surface. Do not remesh for individual distances.
- Spatial queries: nearestLoftTriangle and finishLoftSolidReading supply distance and inside classification. Compare node and primitive work to exhaustive triangles and independent winding near ties.
- Coupling: readLoftComposition evaluates the ordered tree after frame conversion. A single sketch needs no Boolean composition.
- Numerical decisions: Cross-check signs on either side of a surface, at equality and after reflection. Compare any pruned branch with the full nearest search.
- Approximation: Measure distance error relative to the analytic sketch or a refined section law. Matching a new reader alone cannot bound discretization.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The bare sketch reader now owns one part, nearest workspace and hit row instead of allocating all three per probe. Tree scratch is also request-local. Count one initial build, no first or later probe builds and independent behavior after edit and undo.

- satisfied: false

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareField

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.prepareField](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts) returns a point reader for signed distance, normal and dominant chart. A rounded union and a cut use the same ordered weighted contributions.

[AutoMovieGeometryLoftAssembly.test.ts](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts) contains related distance and reflection cases. Direct coverage of the field, tied contributors and both chart modes has no recorded result.

Related assertions appear in `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#returns the world slope and chart of each active union and cut on a placed field`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Use one composition reading per point for all returned properties. A second distance traversal, section grid retention, drawing mesh and mass work are unnecessary.
- Shape construction: shareLoftSkin applies holds and folds before sampling. readLoftChart unwraps the contributing triangle at a seam.
- Spatial queries: Use the nearest surface and winding data of readLoftComposition. Compare witnesses and visit counts with a full scan of a ring and a mirrored difference.
- Coupling: slopeLoftReading combines all weighted slopes. The owner is the first part of greatest absolute weight. Only column mode inverts cumulative phase by binary search.
- Numerical decisions: Check equal absolute weights, a reversed cutter, exact slope cancellation and very small nonzero slopes. Scale before normalizing to preserve direction.
- Approximation: Compare point distances and normals with independent generating sections. Check wrapped and unwrapped shares against authored columns on either side of the seam.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One prepared body supplies all probes through readBody. Reset per-point scratch without retaining a previous answer. Compare first and repeated probes after placement and chart edits and undo with a fresh field.

- satisfied: false

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareProjection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.prepareProjection](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts), through [projectLoftSections.ts](../../../src/internal/loft-solid/projectLoftSections.ts), couples the callable rounded field with ordered line crossings through unsplit section cells. A cutter can introduce an inner wall. A singular section reports ambiguity.

[AutoMovieGeometryLoftAssembly.test.ts](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts) contains related assembly cases. Direct line-section, shared-depth and ambiguity coverage remains unverified.

Missing public cases include cap and tip crossings, shared depths, cutter order and the ambiguous ruling fallback.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: composeLoftNodes requests section ordinals only for projection. Field and crossings share one composition instead of two. There is no mass aggregation or drawing mesh.
- Shape construction: One section slot identifies four corners of the original ruled cell. Intervals describe unrounded sheets. Use the field to locate the rounded surface.
- Spatial queries: Subtraction and division round the slab limits outward. A surviving leaf still tests each cell box before elimination. Count node visits, candidates and actual solves on a narrow beam and on an all-overlap line against the exhaustive walk.
- Coupling: Eliminate one transverse coordinate to solve a quadratic with up to two crossings. Combine intervals in tree order. Equal-depth transitions are atomic and nested subtraction flips cutter orientation.
- Numerical decisions: [projectLoftCell](../../../src/internal/loft-solid/projectLoftCell.ts) forms exact transverse equations for the represented inputs. Integer discriminants and unit-interval signs distinguish crossings. A collapsed edge uses the remaining triangle. One transverse perturbation assigns shared edges consistently. A singular ruling or unbalanced walk flags ambiguity and leaves completed intervals available.
- Approximation: Depth evaluation starts with 64 fractional bits of the integer radical. For a perfect square the exact quotient resolves midpoint ties. Otherwise the two enclosing depths are refined until they round alike. Opposite crossings can still land at the same represented depth. Multiple hits at one depth within an operand flag ambiguity, while equal transitions across operands merge atomically. Compare close entries, reversed winding and tip hits with independent line intersections, then check the rounded contact against the field. A crossing alone cannot certify blend displacement.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader retains one section-bearing hierarchy per distinct sketch, also used for point reads. Count zero builds during interleaved line and point probes. Compare changed and restored placements, mirror and chart settings to fresh readers.

- satisfied: false

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareNet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.prepareNet](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts), through [prepareLoftSkinNet.ts](../../../src/internal/loft-net/prepareLoftSkinNet.ts), produces the first mesh and reusable chart bindings for later transport, including node layout, winding and symmetry metadata.

[AutoMovieGeometryLoftAssembly.net.test.ts](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts) covers changes of reflection and winding and repeat transport. Compare indices and ownership with a separately generated mesh.

Related assertions appear in `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#uses grid fast path for single-part mesh and prepareNet, transforms mirrored meshes in place, and matches fresh across edit and undo` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#a resized ball keeps outward faces and publishes the landed chart`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One cut yields both results. Only a multi-part cut requests source coordinates. There is no independent mass calculation.
- Shape construction: Use a direct grid for an eligible part, otherwise share the skin and contour the composition once. Keep the part and crossing identities before returning to world coordinates.
- Spatial queries: The cut supplies ownership. Check seam and crossing bindings against their original faces, including mirrored and unrelated parts.
- Coupling: The net records the same view, layout and chart directions that carry checks. Cutting separately risks different vertex identities.
- Numerical decisions: Compare reflection and reversed chart rejection before vertex access. Preserve incompatibility order and the first changed node.
- Approximation: Check the initial cut against the generating loft and compare an identity transport with that cut, including normals and diagnostics.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Hold the mesh and net from the same evaluation. Compare one cut with two separate meshing requests and require zero new cuts on compatible carry. After a layout change rebuild and compare undo with a fresh pair.

- satisfied: false

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.reduce

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.reduce](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts), through [reduceLoftSketch.ts](../../../src/internal/loft-solid/reduceLoftSketch.ts), selects retained rows, columns and positions for a declaration under tolerance, pins, mirror groups, prominence and local slack.

[AutoMovieGeometryLoftAssembly.test.ts](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts) covers negative tolerances, symmetric removals and protected features. Compare the retained indices and restored positions with the unreduced sketch.

Related assertions appear in `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#drops sketches and points that the loft through the others holds` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#drops reflected points in pairs and keeps pinned ones`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reduce rows before testing columns on survivors. No contouring, spatial hierarchy or mass aggregation is required.
- Shape construction: Compute opposite points for tipped rows and retain the mapping to original row and point ordinals. Check removed samples against the replacement chords.
- Spatial queries: The ordered curves supply neighbourhoods. A nearest-face search cannot enforce pins or mirror pairing.
- Coupling: Linked mirror removals share a decision. reduceCubicKnots applies the tolerance and local slack to eligible knots.
- Numerical decisions: Refuse an invalid tolerance before fitting. Check equality, protected points and a shallow ridge independently of tangent angle.
- Approximation: Bound final displacement against original rows and columns after both reductions. Count the retained samples and generated faces compared with unreduced input at identical tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Opposite points belong to the current sketch. No removed candidate survives the call. Change a pin or the slack and compare restored selections with direct reduction.

- satisfied: false

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.reflection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.reflection](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts), through [reflectAcrossPlane.ts](../../../src/internal/loft-solid/reflectAcrossPlane.ts), builds a rigid placement from an arbitrary plane so left and right occurrences can share a sketch.

[AutoMovieGeometryLoftAssembly.test.ts](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts) covers reflection twice and invalid directions. Compare a translated oblique plane with a cardinal one.

Related assertions appear in `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#verifies reflection, turns, reduce, carry reuse and prepareDistance pruning boundaries with edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One placement uses no shape build, mass aggregation or copied mesh. Rebuilding both occurrences would require two shapes.
- Shape construction: A reflection reverses orientation. The mesh owner reverses face winding after a reflected placement.
- Spatial queries: A point and normal specify the plane directly. There is no search.
- Coupling: One normalized direction determines both the Householder basis and origin displacement.
- Numerical decisions: A direction without a unit vector raises RangeError. Compare fixed points on the plane and opposite signed offsets.
- Approximation: Measure involution and handedness against a direct point reflection. No fitted orientation is needed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Retain the placement only while the plane is unchanged. Edit its point and restore it, checking axes and translation independently of the sketch.

- satisfied: false

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.sample](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts), through [sampleLoftCharts.ts](../../../src/internal/loft-solid/sampleLoftCharts.ts), returns packed positions at supplied chart pairs on a cubic loft. The same convention covers tips, closed rings and uneven phase spacing.

[AutoMovieGeometryLoftAssembly.sample.test.ts](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.sample.test.ts) covers tips, seams, changed axes and repeated requests. Compare output order with single-point evaluation.

Related assertions appear in `src/geometry/solid/AutoMovieGeometryLoftAssembly.sample.test.ts#sample prepares sketch curves once per batch across N and 2N chart pairs with edit/undo parity` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.sample.test.ts#a sparse chart follows the new chords through both tips, the seam and a change of axis`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Empty input needs no curve preparation. For q pairs at k distinct turns solve at most two column groups per turn instead of up to two per pair. No mesh or mass is built.
- Shape construction: Use generating cubics directly and scatter repeated pairs into their original slots. No triangular proxy is required.
- Spatial queries: Locate the phase interval by binary search for each distinct turn. No surface-nearest traversal is needed.
- Coupling: One or two line groups supply the column values. Blend only when the two owning groups differ.
- Numerical decisions: Check odd buffers and out-of-range pairs before use. Compare both sides of a phase seam and the two poles.
- Approximation: Check original grid knots and independent interior cubic values. A repeated position proves ordering but does not establish between-knot accuracy.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Column work is shared only within the supplied batch. Count one curve preparation for a nonempty input and zero additional fits for repeated pairs. Compare an edited and restored sketch with independent sampling.

- satisfied: false

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.turns

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.turns](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts), through [turnAboutAxis.ts](../../../src/internal/loft-solid/turnAboutAxis.ts), constructs equally spaced placements around a supplied axis. A repeated part can reuse its local geometry at each indexed occurrence.

[AutoMovieGeometryLoftAssembly.test.ts](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts) covers invalid axes and zero, negative and fractional counts. Compare an offset axis and a principal axis with independent rotations.

Related assertions appear in `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#verifies reflection, turns, prepareDistance, reduce and mesh across scales and refusals` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#stands one part at five places of a star and shapes every arm alike`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Emit n requested frames with no shape builds or mass calculations. A copied-geometry control builds n instances instead of sharing one sketch.
- Shape construction: The placement contains only a basis and origin. Rotation preserves winding.
- Spatial queries: Occurrence index gives the angle without a spatial lookup.
- Coupling: Each basis follows directly from its indexed angle. [writeSineCosine](../../../src/internal/binary64/binary64Operations/writeSineCosine.ts) reduces that angle once for both the basis and pivot. The identity requires no trigonometry, leaving n minus one pairs in place of four rotations per entry.
- Numerical decisions: Two cross products isolate the perpendicular pivot offset. For positive cosine, sine squared divided by one plus cosine avoids cancellation near a whole turn. Check an almost axial pivot, rejected counts and directions, the identity and the rotation sign.
- Approximation: Check full orientation and the displacement of an offset point against the generating rotation. A direction-only comparison loses twist.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every placement uses the same normalized axis within the call. Change the count and restore it, comparing the full ordered list with fresh construction.

- satisfied: false
