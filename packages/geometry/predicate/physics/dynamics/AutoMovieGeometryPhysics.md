# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.prepareSubmergedVolume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Kinematics needs a solid's submerged volume and its change with a moving plane. The previous motion-measuring implementation returned only the interval. Geometry owns the static cutting calculation in `src/internal/submersion/prepareSubmergedVolume.ts`. The consumer in `packages/kinematics/src/internal/motion-measuring/prepareVolume.ts` calls this reader and combines its four partials with the frame axes. Independent consumer checks remain outstanding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A solid needs neither density nor inertia. A sphere and a box need no triangulation for volume. A hull uses oriented loops from `buildPhysicalHullFaces` without building UVs, draw normals or support tables. Compare those zero output counts with `buildConvexHull` on the same points. Terrain and open meshes have no inside.
- Shape construction: The two round shells share 64 ring directions and the capsule's meridian. Compare their trigonometric evaluations with separately prepared shells, and the final brackets with analytic sections.
- Spatial queries: Bounds use the greatest vertex distance of the enclosing mesh or the direct primitive radius. No search tree is requested.
- Coupling: One preparation shares the local coordinates and heights for the volume and section. The caller supplies each plane independently.
- Numerical decisions: The signs of vertex heights determine the submerged part. Cases near cancellation and first contact need exact control and predicate counts.
- Approximation: The inner and outer lathes differ from the true curved surface. Verify the bracket width and propagated error on the consumer's planes, including tiny caps.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller retains the prepared query for an unchanged solid. The mesh reads positions once, and delays the face constants until a cut needs them. Compare cold, repeated, edited and restored probes, including whole and dry queries and the ring lookup counts from `packages/kinematics/src/internal/motion-measuring/submergeSolid.test.ts`. No current run establishes parity.

- satisfied: false

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.ISubmergedVolume.below

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSubmergedVolume` binds a solid in local metres. Its `below` reader supplies the two volumes and, on demand, the gradient of their mean. The measuring consumer needs these partial derivatives before composing them with frame motion. Public cases for both modes are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A value-only query skips the section moments. Compare zero section edges in that mode with a positive count on the same partial cut requesting a gradient.
- Shape construction: A sphere uses the disk of intersection. Flat faces contribute oriented segments to a signed section, including at a concavity.
- Spatial queries: A wholly dry solid needs only vertex heights. A fully submerged mesh uses its signed volume. Compare with clipping every tetrahedron.
- Coupling: Each signed section supplies minus the area and first moments divided by the length of the plane normal. The two round shell gradients have equal weight.
- Numerical decisions: `planeHeight` resolves cancellation by summing the three products and the origin height on an integer grid. `src/internal/submersion/sectionMoments.ts` averages the open and closed cuts for a face in the plane. Verify face, edge and corner limits with an independent section.
- Approximation: The derivative belongs to the reported midpoint, with no time step or fitted slope. Compare partial cuts with analytic controls and the consumer's derivatives separately.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Heights are local to one prepared reader. Later heights overwrite all vertex slots. Vary the plane and restore it with and without gradient output. Face visits, retained position reads, signs and ordered findings await independent evidence.

- satisfied: false

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.projectedTriangleCover

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The moving triangle in `packages/kinematics/src/internal/motion-measuring/prepareCover.ts` is already projected in the fixed site's plane. Its `commonArea.ts` calls `src/internal/submersion/projectedTriangleCover.ts` for the static intersection area and the optional six corner derivatives. The previous area-only operation supplied no corner variation. Kinematics owns moving the corners and normalizing the sum. Public and consumer proof is pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The existing polygon intersection and area readers supply the value. Omit all derivative clipping without an output array.
- Shape construction: No fitted outline, hierarchy or mesh is needed for the two triangles.
- Spatial queries: At most nine moving-edge and fixed-half-plane pairs bound the derivative work. Compare with reconstructing overlap separately for each component.
- Coupling: Integrate the two linear corner weights over each surviving edge interval. Each edge supplies both endpoint derivatives in the same traversal.
- Numerical decisions: Exact determinant signs, rational interval comparisons and half weight on a shared boundary determine the edge contribution. Test orientation reversal, coincident edges and exact ties.
- Approximation: There is no difference step. The value follows `intersectConvexPolygons` and `measureTuplePlanarArea`. Compare both area and first variation against independent symbolic overlaps.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The moving corners can change at each probe. Direct clipping owns no retained index. Compare an edit and undo with cold queries, all six overwritten output slots and the value-only path. No current review or run covers the consumer.

- satisfied: false

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.prepareShapePairContact

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/physics/dynamics/AutoMovieGeometryPhysics.ts` delegates both solids to `src/internal/physical-pair-contact/prepareShapePairContact.ts`. Physics's `readPhysicalContact` needs a signed gap, oriented normal and both witnesses. A prediction also needs inclusive admission before rounding. Two boxes of half width 0.5 at x = −2⁻⁵⁴ and 2 have gap 1 + 2⁻⁵⁴. Copying the nearest value 1 to both endpoints admitted a false hit at 1. The prepared reader now resolves the gap from the original offsets.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Two distinct shapes need two local core preparations. Repeating the same shape reference needs one. Each probe produces contact and bounds in one ranked query with no mass calculations, against two queries for independent contact and cutoff readers.
- Shape construction: A ball contributes a centre and a capsule an axis. The other cores consist of eight box corners or the supplied or extracted convex hull. No sampled surface is needed.
- Spatial queries: The general contact needs the two supporting features, including on overlap. Compare separated and nested boxes and reversed operands with independent support planes in `src/internal/physical-pair-contact/prepareShapePairContact.test.ts`.
- Coupling: The same direction determines the gap and both ordered witnesses. A shared translation can obscure both offsets, so preserve the original frames through projection and rounding.
- Numerical decisions: `readRoundPair.ts` projects the difference of the two axes. `prepareMixedContact.ts` now also sends two polyhedra through ranked `separateCores` with `refineCoreGap` and `roundSeparationGrid`. A failed or uncertified query raises a solver refusal before any prior workspace bounds can escape. The wrapper reads both world witnesses and the midpoint from the same result, swapping the two witnesses when it reverses the normal. The least binary64 upper bound admits exactly the gaps at or below a binary64 prediction.
- Approximation: The reported distance rounds to nearest. It cannot stand in for either endpoint. Check positive and negative sub-tick differences, exact equality and rejected reads against exact dyadic placements. No current result covers the changed Physics readers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareMixedContact` binds one workspace and one packed pair per prepared reader. It fetches live pose fields before mutating shared scratch and returns independent points. `readRoundPair` packs the two poses locally. At 8 and 16 queries the hull edit case calls for one capture per preparation against N cold captures. Check the midpoint and bounds after edits, undo and reentrant reads. No current suite or independent proof is available.

- satisfied: false
