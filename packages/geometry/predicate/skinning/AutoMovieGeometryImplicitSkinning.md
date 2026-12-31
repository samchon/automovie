# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.fitRegion

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[fitImplicitRegion](../../src/internal/implicit-surface/fitImplicitRegion.ts) fits a field of limited support to listed vertices and their normals. The caller names the vertices, the segment and the ends that are joints, so no body part is known here. [evaluateHumanContactFieldTask](../../../human/src/internal/self-contact/evaluateHumanContactFieldTask.ts) uses it. Fewer than four remaining vertices, a singular system, and a support radius of zero or beyond binary64 give null.

[src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) detects a repeated membership read and a fit from three vertices. [src/internal/implicit-surface/fitImplicitRegion.test.ts#a cloud without a solution or a finite scale gives no region](../../src/internal/implicit-surface/fitImplicitRegion.test.ts#L46) checks a singular system, a cloud on one point and two overflowing scales.

The caller states the share of the segment that a joined end gives up. Without one the region ends at the joint itself. Human states the twentieth of Vaillant et al. 2013. The cap follows the distance between the samples, and the support radius follows the farthest sample, so both scale with the region. The operation knows vertices, normals and a line, and holds no other threshold than the rounding of the coordinates. [src/internal/implicit-surface/fitImplicitRegion.test.ts#a region without a stated cut ends at the joint itself, closed by a flat cap on its plane](../../src/internal/implicit-surface/fitImplicitRegion.test.ts#L202) checks the cap at both ends of a segment.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the listed vertices are read, and only the sampled ones enter the linear system.
- Shape construction: A joined end is cut at the stated share of the segment and closed by a flat cap as dense as the samples. [src/internal/implicit-surface/prepareImplicitContact.test.ts#closes a joined capsule cut end so the field falls below 1/2 past 20 mm outside the skin](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L1047) detects an open end.
- Spatial queries: Sampling visits every kept vertex once for each sample. The spacing of the cap compares all pairs of samples, which is quadratic in their number.
- Coupling: Values and normals of all centres are solved in one dense system. [src/internal/implicit-surface/fitHermiteField.test.ts#interpolates zero and the normal at every centre](../../src/internal/implicit-surface/fitHermiteField.test.ts#L28) checks both at the centres.
- Numerical decisions: Sampling works relative to the first vertex and treats distances within their rounding as equal, so the first vertex wins. [src/internal/implicit-surface/fitImplicitRegion.test.ts#a cloud far from the origin keeps its samples and its field](../../src/internal/implicit-surface/fitImplicitRegion.test.ts#L31) moves a cloud by up to 2048 m and compares its samples and weights bit by bit. No case fits a nearly singular cloud.
- Approximation: The fit constrains the sampled centres. An omitted point can lie off the zero set. The caller can measure the discrepancy on any specified list using `measureRegion` below without charging that walk to every fit. [The capsule and frustum control](../../src/internal/implicit-surface/fitImplicitRegion.test.ts#L104) compares 25, 50, 100 and 200 centres with separate walks over the retained vertices and over the generating surfaces. The maxima on those sets agreed within a factor of two. A fit alone certifies no continuous clearance. Contact evaluates the declared field and, where available, the posed triangles.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The field stores the segment, joined ends, sample count and cut as ordinary data. [The archive and edit case](../../src/internal/implicit-surface/fitImplicitRegion.test.ts#L127) checks two kinds of segment, a byte-identical round trip, twelve axis scales, four interior edits, a normals edit, a failed solve and undo. An interior bulge left the box unchanged but put the old field 5.767 mm from the skin against 1.972 mm for a fresh fit.

[carryFittedContact](../../src/internal/implicit-surface/carryFittedContact.ts) therefore carries the segment in the carrier frame and refits once from the region members if positions, normals or the segment changed. The mesh supplies those members in vertex order. Changed fields get a new grid on first demand. Unchanged fields keep theirs. A failed fit leaves the first index intact. A field supplied without fit inputs retains its authored mapping. [The two-region case](../../src/internal/implicit-surface/carryFittedContact.test.ts#L131) compares retained queries and fresh ones.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.measureRegion

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts).

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[measureImplicitRegion](../../src/internal/implicit-surface/measureImplicitRegion.ts) takes a Hermite field, positions in its frame and a list of vertices. It estimates the greatest distance from those vertices to a zero of the field in metres. This is a static shape query. The choice of vertices and the decision about a usable fit belong to the caller. The same walk serves the zero plane of a single term and the two cut surfaces in [fitImplicitRegion.test.ts](../../src/internal/implicit-surface/fitImplicitRegion.test.ts#L104).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the distance is returned. An empty list costs no field evaluations. [The stationary point case](../../src/internal/implicit-surface/fitImplicitRegion.test.ts#L182) counts the first read and refuses any read past a failed walk.
- Shape construction: No mesh, grid or new fit. Each evaluation sums the original centres and their derivatives.
- Spatial queries: The list specifies every probe. No spatial search can discard an arbitrary listed point on the basis of its order.
- Coupling: Each walk uses the value and gradient from the same evaluation. A Newton step covers at most an eighth of the support radius. Halving stops at a millionth of that radius, so at most 17 trials per step and 64 steps per point precede a refusal. Only a shorter tangent projection worth more than the stopping distance asks for another evaluation.
- Numerical decisions: The walk accepts a step only on a strict decrease of absolute value. A stationary nonzero point or exhausted walk returns infinity. The plane case checks the normal distance at 20 mm even when the gradient first takes the walk sideways.
- Approximation: The returned estimate includes the local residual divided by the gradient length. The estimate is for one zero reached from each point. It proves neither global nearest distance nor a bound on unlisted points. [The independent short steps](../../src/internal/implicit-surface/fitImplicitRegion.test.ts#L104) compare the greatest estimate with a second walk on the same vertices and with 1,840 offset probes per surface and resolution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller holds the fit. A measurement shares one gradient vector across all points, reuses the accepted value and gradient at the next step and builds no index. A changed list or position therefore needs no new fit. [The field controls](../../src/internal/implicit-surface/fitImplicitRegion.test.ts#L104) vary both fits and probes. A stopped walk leaves no state in the next call.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareContact

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareImplicitContact](../../src/internal/implicit-surface/prepareImplicitContact.ts) moves posed vertices that another region invades out to the crease of the two fields. The input is a set of fitted regions with their carriers and pairs, a clearance and posed places that any skinning can have made. The result is a sparse list of shifts at one pose. It is a static query of shapes and keeps no motion or force, so it belongs to Geometry. No part is named. [prepareMeshContact](../../src/internal/implicit-surface/prepareMeshContact.ts) reads the same projection in [prepareImplicitRegions](../../src/internal/implicit-surface/prepareImplicitRegions.ts) for a whole mesh with its own skin.

[src/internal/implicit-surface/prepareImplicitContact.test.ts#a vertex moves exactly onto the crease of two plane fields, and only from the invaded side](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L421) detects a wrong target and a moved free vertex. [src/internal/implicit-surface/prepareImplicitContact.test.ts#refuses a pair of one region and a negative clearance](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L1011) covers the refusals.

[holdImplicitOrientation](../../src/internal/implicit-surface/holdImplicitOrientation.ts) bounds each moving face by its projected area polynomial with any positive quadratic term dropped. At a fraction t of the first zero the concave lower bound retains at least 1 − t of the original area. The first correction reserves one tenth, half the reserve in Smith's step. Later corrections halve that margin. A common step over a connected patch enforces the remaining restriction even if the local rounds run out. A hold fades by at most half the rest edge length from each end.

[prepareImplicitContactSmoothing](../../src/internal/implicit-surface/prepareImplicitContactSmoothing.ts) balances the magnitudes of 1 − w(1 − q) at neighbour modes q = −1 and 1/2. This gives w = 4/5. Four passes first put (3/5) to that power below the centre weight of 1/5. This analysis concerns the linear filter. The face test follows every obstacle and seam limit. [The pose sweep](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L339) checks every oriented face of turning spheres, a bent tube and crossing tubes over 31 poses each.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Regions outside every pair have no members and no grid. Rest values and rest distances are measured for a vertex when a pose first needs them.
- Shape construction: The sparse shifts are collected before testing the area of each affected face. The index supplies the interior faces and the joins. A face across labels enters only when all three positions belong to posed regions. No unposed neighbour is read.
- Spatial queries: Posed field boxes, skin boxes and slabs along the carriers reject a pair before any vertex is read. Clusters of vertices are then dropped by one distance certificate. [src/internal/implicit-surface/prepareImplicitContact.test.ts#rejects the empty corners of a rotated support box](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L676) and [src/internal/implicit-surface/prepareImplicitContact.test.ts#moves no vertex of two skins that stand twice the clearance apart or farther](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L1400) check these gates.
- Coupling: Each side marches to the shared crease and stops short of it by the clearance. Deep contact that would turn a face over stays partly unresolved, and `short` of the projection states the greatest distance that is left. [src/internal/implicit-surface/prepareImplicitContact.test.ts#a push that a face holds back states how far its vertices stay from the crease](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L542) compares it with the crease of two planes.
- Numerical decisions: [prepareRegionPlacement](../../src/internal/implicit-surface/prepareRegionPlacement.ts) grows posed field boxes outward by a margin of 128 rounding units of their farthest reach, derived in the source. Boxes that only touch count as meeting. [src/internal/implicit-surface/prepareImplicitRegions.test.ts#two field boxes that only touch are read, and have no overlap beyond the rounding](../../src/internal/implicit-surface/prepareImplicitRegions.test.ts#L71) checks boxes that overlap, touch and part. A march without a depth takes at least a quarter of the fall that each step promises, or halves the step. It ends at a step below a thousandth of the stated deviation, so it cannot cycle and no length limits a curved way. A vertex that finds no way out counts in `short` with the depth that is left. [src/internal/implicit-surface/prepareImplicitRegions.test.ts#a march without a depth follows a way that curves down to the crease](../../src/internal/implicit-surface/prepareImplicitRegions.test.ts#L49) reaches an elliptic crease within the last step. [src/internal/implicit-surface/prepareImplicitRegions.test.ts#a march without a depth ends in a dead end and tells how deep the vertex stays](../../src/internal/implicit-surface/prepareImplicitRegions.test.ts#L61) compares the depth that is left with a closed one.
- Approximation: Fields are read from grids whose spacing follows from the stated deviation. [boundImplicitBend](../../src/internal/implicit-surface/boundImplicitBend.ts) bounds the bend of the field over its whole box, so the read field differs from the fitted one by no more than a surface moved by the deviation. Where the fitted distance rises by g per metre, its surface moves by 1 / g of that. [src/internal/implicit-surface/prepareImplicitGrid.test.ts#the surface of a fitted field stays within the deviation that sets its samples](../../src/internal/implicit-surface/prepareImplicitGrid.test.ts#L50) checks one capsule. [src/internal/implicit-surface/boundImplicitBend.test.ts#the bend bound is no less than any second difference of the field in its box](../../src/internal/implicit-surface/boundImplicitBend.test.ts#L11) compares the bound with differences at 4096 places for near, far and coincident centres. A shortfall within that deviation is not stated, because the sampled fields place the crease no nearer. The contact is defined by the fields that the caller hands in. How near a fitted field lies to its skin is answered under `fitRegion`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller may hand in a region index. A changed pair, carrier or clearance then keeps the fields, surfaces, seams and rings, because the index reads none of them. Only the member lists of the pairs, the clusters and the rest values are made again. Without an index the preparation makes its own. A changed region needs a new index.

The projector owns its pose buffers. Those that carry a state from pose to pose are the active pairs, the bounds, the refit marks, the certificates and the offsets of moved vertices. The source clears each of them before it is read again. Rest distances and rest fields are filled at first need, follow from the rest shape alone and are shared by all projectors of one preparation. So the answer depends on the inputs and the pose, and an edit and its undo give what a fresh preparation gives.

[src/internal/implicit-surface/prepareImplicitContact.test.ts#depends on the pose alone](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L875) compares a used projector with a fresh one after other poses, and [src/internal/implicit-surface/prepareImplicitContact.test.ts#moves no vertex when posed past twice clearance, pushes when brought inside, and replays identically after separation](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L1438) repeats a contact after separation. [src/internal/implicit-surface/prepareMeshContact.test.ts#a clearance and a pair edited over one region index answer as over an index of their own](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L929) edits both over one index, compares each answer with that over an own index and returns to the first one.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareMeshContact

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareMeshContact](../../src/internal/implicit-surface/prepareMeshContact.ts) binds the strain and the contact that a mesh declares. [restoreHumanSkin](../../../human/src/internal/skin-rig/restoreHumanSkin.ts), [prepareSkinSolver](../../src/internal/skin-keys/prepareSkinSolver.ts) and [prepareSkinContact](../../src/internal/skinning/prepareSkinContact.ts) use it. The option `skipTargets` saves the targets of the cut regions for poses that leave every target at rest. The same area test as in `prepareContact` limits the push after reconstruction. Skinning and this static correction share the mesh and its rest links. Neither the order of poses nor a physical time step enters the result.

[src/internal/implicit-surface/prepareMeshContact.test.ts#refuses a mesh without contact or with an unknown carrier](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L814) and [src/internal/implicit-surface/prepareMeshContact.test.ts#rejects an unbound contact mesh during preparation](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L135) cover the refusals. [packages/render/src/internal/skeletal-pose/prepareModelSkinDrawingCorrectives.test.ts#projects contact from the corrected surface](../../../render/src/internal/skeletal-pose/prepareModelSkinDrawingCorrectives.test.ts#L344) reaches a drawn skin. Its result on this source is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The caller chooses between sparse rest displacements and full posed positions. Only the first needs the inverse of the blend.
- Shape construction: A region is cut out of the mesh when a pose first touches it. Its targets are scattered once for all regions.
- Spatial queries: Contact reads the shared region index. [src/internal/implicit-surface/prepareMeshContact.test.ts#indexes rest bones once when resolving many contact region carriers](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L864) detects a repeated search for carriers.
- Coupling: Strain is solved on the driven surface, the remaining expression is added, and contact follows on the sum. [src/internal/implicit-surface/prepareMeshContact.test.ts#resolves contact on the reconstructed surface](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L628) compares this order with separate calls.
- Numerical decisions: `skipTargets` leaves the targets out of the cut regions. A pose in contact with a nonzero target weight is then refused with a `RangeError`. [src/internal/implicit-surface/prepareMeshContact.test.ts#skips the reverse vertex map for a zero-weight bake](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L743) compares the results at zero weights bit by bit. [src/internal/implicit-surface/prepareMeshContact.test.ts#a contact that skips the targets refuses a target weight, and a pose without contact reads none](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L949) checks the refusal and the pose that follows it.
- Approximation: A caller states the deviation of the grids through the index that it hands in. Without an index the shared default of 1 mm holds. [prepareSkinPoisson](../../src/internal/skinning/prepareSkinPoisson.ts) ends the strain solve where its residual bounds the error of every vertex by that 1 mm. The screen of the operator gives this bound, and the source derives it. A solve that runs out of passes states the share of its load that is left as `load` of `missed`. [prepareStretchLimit](../../src/internal/skinning/prepareStretchLimit.ts) then moves the vertices until every triangle keeps the declared stretch, or states `stretched` or `leaned`. A fixed edge, or a triangle of three fixed corners, that is over the limit is proven from the shift alone before any iteration and states `stretched`, while the other triangles are limited all the same. The last crossing of the bound toward a feasible correction is closed by [bracketedCrossing](../../src/internal/numeric-search/bracketedSearch/bracketedCrossing.ts) inside its bracket. The cost of the stricter end of the solve is not measured. The fields come with the mesh. How near a fitted one lies to its skin is answered under `fitRegion`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The result holds the shared region data, the strain operator and the cut regions. Each region is cut and its targets are scattered once, at the first pose that touches it. Instances share all three and own their buffers. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) counts two member requests over all instances and poses.

An edit needs a new preparation, and the caller hands in what the edit leaves. [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) hands in the carried index of the regions and the strain operator, which reads neither targets nor links. Nothing is kept outside the result, so an undo gives what a fresh preparation gives. [src/internal/skin-keys/prepareModelSkins.test.ts#an edit draws as a fresh preparation, there and back, and keeps the parts that read nothing of it](../../src/internal/skin-keys/prepareModelSkins.test.ts#L146) edits the targets, the weights, the links and one region of a strained skin in contact, each alone. It restores each and compares the drawn surfaces with those of fresh preparations.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareRegionIndex

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareImplicitRegionIndex](../../src/internal/implicit-surface/prepareImplicitRegionIndex.ts) holds the queries of one mesh that no pair of regions changes. [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts), [carryFittedContact](../../src/internal/implicit-surface/carryFittedContact.ts) and [prepareImplicitRegions](../../src/internal/implicit-surface/prepareImplicitRegions.ts) use it directly, for a new skin, an edited shape and a single contact. The caller gives the regions, their labels and the mesh, and no body part is named here. It can state the deviation of the sampled fields. Without one the shared [DRAWN_DEVIATION](../../src/internal/drawn-deviation/DRAWN_DEVIATION.ts) of 1 mm holds. A deviation of zero, below zero or infinite is refused.

[src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#prepares only demanded skin regions and reuses a refitted winding tree](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L357) detects work for an empty or disconnected region. It has not run on this source.

[prepareSeamWeld](../../src/internal/mesh-topology/prepareSeamWeld.ts) joins the copies of a place that a seam makes. Two neighbouring binary32 numbers part by at most 2^-23 of their size, and that share of the largest coordinate read so far is the joining distance. So it follows from how coordinates are stored and holds at any size above the least normal number.

The result is a prepared query over the surfaces of the regions, which is static, so it belongs to Geometry. `prepareContact` and `prepareMeshContact` take it, so several contacts over one mesh read one index. [src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#sharing the mesh index across preparations is bit-identical](../../src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#L304) shares it among preparations. The strip and the closed region cited below are other shapes than those tubes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Members, triangles, grids, surfaces, seams and rings are each built at the first request. The cited case counts no coordinate read and no grid before a surface is requested.
- Shape construction: One count and fill pass packs the interior triangles of each region in source order and keeps the crossing triples for both seam distances and the final face test.
- Spatial queries: Two passes over the triangle buffer serve all regions. [src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#scans the triangle index buffer once across multiple geodesicToPartner queries](../../src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#L552) counts them.
- Coupling: A seam distance runs over welded vertices inside one region from the edges that cross to its partner. It stops at twice the larger support radius.
- Numerical decisions: The joining distance follows the largest coordinate of the region that is joined. A corner joins the first place within that distance along each axis, also across the border of a cell. Copies that part by more than one binary32 step at the largest coordinate stay apart. [prepareRegionSurface](../../src/internal/implicit-surface/prepareRegionSurface.ts) reads that numbering and leaves out an edge between two copies, so neither can make a closed region count as open. [src/internal/mesh-topology/prepareSeamWeld.test.ts#numbers places in the order in which they come, and gives copies one number](../../src/internal/mesh-topology/prepareSeamWeld.test.ts#L7) checks copies 1e-8 m apart at 1 m. [src/internal/mesh-topology/prepareSeamWeld.test.ts#joins copies one binary32 step apart at any size, also across the border of a cell, and none farther apart](../../src/internal/mesh-topology/prepareSeamWeld.test.ts#L28) checks both sides of the joining distance at three sizes. [src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#a face between two copies of a corner leaves a closed region closed, and a missing face opens it](../../src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#L606) covers an edge between two copies. [src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#sharing the mesh index across preparations is bit-identical](../../src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#L304) compares shared and separate preparations over nine poses.
- Approximation: Seam distances follow mesh edges, so they are never below the distance over the surface. [IImplicitRegionIndex](../../src/internal/implicit-surface/IImplicitRegionIndex.ts) derives how far they can exceed it. Up to the first triangle that touches the partner, the edges add up to at most 2 / sin(a) times the surface distance, where a is the least angle of the crossed triangles. One edge across the seam comes on top. The projection takes the least of this distance and the depths of the field and the surface, so a distance that is too long never moves a vertex farther than those ask. [src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#a seam distance runs along the edges of a strip, over seam copies, and ends below the wider support](../../src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#L508) compares every distance on a strip with a closed one. Grids follow the stated deviation by the bound described under `prepareContact`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller owns the index and passes it on. It belongs to one input. Each member is made once for each region, at the first request, and kept for all later ones. The seam copies of a region are joined once, and its surface, its seam distances and its rings read that one numbering. No region reads the vertices of another for it. A preparation that throws is not recorded, so the next request makes it again.

[src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#prepares only demanded skin regions and reuses a refitted winding tree](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L357) moves a surface and returns it, and compares each distance with a fresh index. The hierarchy is refitted in place and keeps the order of the triangles. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#retries failed skin preparations without publishing an incomplete index](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L411) interrupts the first scan and repeats it.

[carryFittedContact](../../src/internal/implicit-surface/carryFittedContact.ts) follows an edited shape. The members, the triangles and the seam edges read labels and faces alone, so the new index borrows them. A region whose field and vertices stay keeps its rest surface, its rings and its distances from the seams with other such regions. The other regions measure these again at the first request. [src/internal/implicit-surface/carryFittedContact.test.ts#answers as a fresh index after an edit inside one region, and keeps what the other region reads alone](../../src/internal/implicit-surface/carryFittedContact.test.ts#L131) compares such an index with a fresh one. [src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#the surface, the seam distances and the rings of a region share one join of its seam copies](../../src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#L521) counts one join for all three in any order.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.partitionRange

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[partitionImplicitRange](../../src/internal/implicit-surface/partitionImplicitRange.ts) shares a count among consecutive ranges. It knows nothing of skins or threads.

The input is a count, the most ranges and the fewest items worth a range. The result is arithmetic on whole numbers, without a thread, a clock or a store, so it lies within the math of Geometry. How the ranges are run stays with the caller. It holds no limit of its own beyond one range and one item. It applies to any list of independent samples, such as the angles of one step of `bakeInBetweensBatch`. [src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#lockstep wave baking matches independent per-spec bakes bitwise across chunk orders](../../src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#L446) divides those angles into one, two and four ranges and evaluates the ranges backwards with the same result.

[src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#partitions ranges and bakes adaptive in-betweens individually and in lockstep batches](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L14) detects a gap, an overlap and a lost end. An empty count gives no range.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The work follows the number of ranges and not the count, so a count past 32 bits costs no more than a small one.
- Shape construction: Not applicable. No shape is built.
- Spatial queries: Not applicable. No place is asked for.
- Coupling: Reviewed, nothing to separate. Each range takes its part of what is left, rounded up, so the larger ranges come first and the last one takes the rest.
- Numerical decisions: A quotient n / k that is not whole lies at least 1 / k from the next whole number, and its rounding is at most n / k times 2^-53. For every safe integer n that is less than 1 / k, so rounding never moves a quotient onto or past a whole number. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#implicit work partitions and requests only unresolved intervals once per angle](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L428) checks fractional limits, counts past 32 bits and sizes that differ by one at most. Beyond the safe integers a count of items is not exact.
- Approximation: Not applicable. All results are whole numbers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps nothing and needs no preparation. [src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#partitionImplicitRange covers [0, count) disjointly and respects minGrain](../../src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#L425) compares whole lists of ranges with stated ones. The answer depends on the three arguments alone, and each call returns a new list. So an edited count and its undo give what a fresh call gives.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshContact.instantiate

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[instantiate](../../src/internal/implicit-surface/prepareMeshContact.ts) gives a projector that returns sparse displacements in the rest and posed frames. [prepareSkinSolver](../../src/internal/skin-keys/prepareSkinSolver.ts) and [prepareSkinContact](../../src/internal/skinning/prepareSkinContact.ts) use it for draws and bakes.

[src/internal/implicit-surface/prepareMeshContact.test.ts#gates skinning by posed bounds and isolates two projectors](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L779) detects skinning of a separated pose and a buffer shared by two projectors. Both callers name no body part. The projector owns the mutable push and area buffers. Its geometry follows from the overlap of the posed regions and the face test under `prepareContact`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Without strain, only touching regions are skinned. Normals and resolved weights are read only when contact or the caller needs them. [src/internal/implicit-surface/prepareMeshContact.test.ts#reconstructs driven positions and adds what they change of the expressed normals](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L294) counts the reads of the weights.
- Shape construction: None at a pose. Displacements refer to vertices of the source mesh.
- Spatial queries: The posed field boxes choose the regions before any vertex is skinned.
- Coupling: A vertex that strain and contact both move is inverted once for its total. The generated cases for linear and dual quaternion skinning in the [same file](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L693) skin the rest displacement again and land within 1e-12 of the projection.
- Numerical decisions: A blend whose determinant is zero has no inverse. The nearest displacement is written and counted in `missed`. [src/internal/implicit-surface/prepareMeshContact.test.ts#places contacting points without inverting a singular blend](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L143) checks that count. For any other blend the rest displacement is at most the shift divided by the least scale of the blend, and it lands on the projection up to rounding. A reader that stores it in binary32 adds at most 2^-24 of that length. [src/internal/implicit-surface/prepareMeshContact.test.ts#takes a push back through a blend a tenth of a degree before a half turn, and lands on it](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L213) checks that limit and the landing within 1e-9 where the determinant is close to zero. What the correctives of the mesh stay short of is stated as `short` of `missed`, unless the caller supplied their offsets and so knows it. What a contact stays short of its push is stated there too, and the greater of both counts.
- Approximation: The displacement carries the bounded errors of the sampled fields and of the strain solve, as answered under `prepareMeshContact`. The way back to rest adds rounding alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each projector owns its buffers and prepares the skin evaluation, the correctives and the cut regions at first need. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) compares a second instance and a fresh preparation over alternating poses. A corrective offset array is handed in by the caller for one pose and is not kept.

No value passes from one pose to the next. The posed places are cleared or written for every region that the pose needs. The weights of the expression are written for every target, and its vectors only for a pose that has one. The matrices and their places are written before each inverse. The displacements that are returned are new arrays. [src/internal/implicit-surface/prepareMeshContact.test.ts#two projectors in turn with other expression weights answer as fresh ones after a strain solve](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L987) uses two instances of one preparation in turn and compares each answer with that of a fresh one.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshContact.instantiatePositions

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[instantiatePositions](../../src/internal/implicit-surface/prepareMeshContact.ts) gives a reader that writes whole posed surfaces. [restoreHumanSkin](../../../human/src/internal/skin-rig/restoreHumanSkin.ts) binds one for the body and one for each mouth surface with strain, at the first query for that surface.

[src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) compares its positions with the skinned surface plus the sparse shifts. Binding sets no threshold and names no body part. The surfaces of a pose, with the shares of the contact hold, are answered under `project` and `skin`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Binding makes the contact projector and the strain solver. The skin evaluation and the correctives wait for the first pose. No inverse of the blend is formed.
- Shape construction: None. Vertices keep their numbers.
- Spatial queries: None at binding. Poses use the shared region data.
- Coupling: Both members of the reader share one skin evaluation and one corrective reader.
- Numerical decisions: None at binding. The members check the length of the buffers.
- Approximation: Binding adds none of its own. Errors of strain and contact are described under `project`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Readers share the region data and the strain operator and own their work buffers. The skin evaluation and the corrective reader are made once for each reader, at the first pose, and both members use them. The caller owns the position and Jacobian buffers. The shared data follow from the mesh and the rest links alone, so readers used in turn do not reach each other. [restoreHumanSkin](../../../human/src/internal/skin-rig/restoreHumanSkin.ts) keeps one reader for each surface. The cited case uses one reader over alternating poses. [src/internal/implicit-surface/prepareMeshContact.test.ts#two readers of positions in turn answer as fresh ones, through correctives, weights and refusals](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L1061) uses two readers of one preparation in turn, on a skin with correctives, and compares each answer with that of a fresh reader.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshPlacement.skin

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[skin](../../src/internal/implicit-surface/prepareMeshContact.ts) writes the skinned surface before strain and contact, with the correctives of the pose. It serves as a control for `project`.

The input is a pose with the target weights. The result is the posed surface in the frame of the model, which the skinning of Geometry owns. The member blends the rows that the mesh states, names no part and holds no threshold. It does not reach the hold of a contact. With `project` it tells what strain and contact change at one pose, from one blend.

[src/internal/implicit-surface/prepareMeshContact.test.ts#places contacting points without inverting a singular blend](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L143) compares the positions of two tubes with closed ones within 1e-9. The case cited last under calculation places a fan of five points with a fold, which has no contact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Neither strain nor contact is solved. The member takes no Jacobian buffer and computes none.
- Shape construction: None.
- Spatial queries: None. Each vertex is blended from its own row.
- Coupling: The blend is the one that `project` starts from, so both surfaces differ by strain, expression and contact alone.
- Numerical decisions: A buffer of another length is refused with a `RangeError`, which the [public case](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) checks for a short one. Dual quaternions that cancel follow the joint with the greatest weight, as [prepareSkinBlend](../../src/internal/skinning/prepareSkinBlend.ts) states.
- Approximation: None beyond rounding in the blend. The member returns what the surface stays short of its correctives as `short`, or nothing where it meets them. [src/internal/skinning/prepareSkinOffsets.test.ts#a nearly collapsed blend tells how far its fold stays short, and an ordinary one tells nothing](../../src/internal/skinning/prepareSkinOffsets.test.ts#L373) reads that distance through this member, `project` and `instantiate`. [src/internal/implicit-surface/prepareMeshContact.test.ts#the surface before contact has its fold and its stated weight at closed places](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L1022) compares a fold with three stated weights at closed places within 1e-12.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The member reuses the skin evaluation of its reader and writes every coordinate, so nothing of an earlier pose remains. The [public case](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) places alternating poses into one buffer and compares each result after the projection. The weights and the corrective offsets of a pose are read again in each call. [src/internal/implicit-surface/prepareMeshContact.test.ts#two readers of positions in turn answer as fresh ones, through correctives, weights and refusals](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L1061) compares this member alone with a fresh reader over three poses and weights and a return to the first.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshPlacement.project

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[project](../../src/internal/implicit-surface/prepareMeshContact.ts) writes the final posed surface and returns what its strain, its contact and its correctives do not meet. [createHumanSkinInstance](../../../human/src/internal/skin-rig/createHumanSkinInstance.ts) uses it for the body and the mouth.

[src/internal/implicit-surface/prepareMeshContact.test.ts#resolves contact on the reconstructed surface](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L628) compares it with strain and contact applied apart. [packages/render/src/internal/skeletal-pose/prepareModelSkinDrawingCorrectives.test.ts#limits the strain of the surface that the correctives moved](../../../render/src/internal/skeletal-pose/prepareModelSkinDrawingCorrectives.test.ts#L467) compares a drawn skin with it. Its result on this source is outstanding. The caller asks for a corrected surface in one pose. The crease and projected area of that surface determine the push under `prepareContact`, with any unresolved correction returned to the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Without a Jacobian buffer, only the matrices that the strain solve needs are computed. Equal driven and resolved weights skip the expression step.
- Shape construction: None. Positions change and the faces stay.
- Spatial queries: Contact runs only when the posed field boxes of a pair meet.
- Coupling: Strain uses the driven weights, then the remaining expression is added, then contact follows. The [case with driven and expressed targets](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L294) checks positions and Jacobians at three weights within 1e-12.
- Numerical decisions: A position buffer or a Jacobian buffer of another length is refused. The public case refuses a short position buffer. [src/internal/implicit-surface/prepareMeshContact.test.ts#two readers of positions in turn answer as fresh ones, through correctives, weights and refusals](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L1061) refuses Jacobian buffers of three wrong lengths and checks that no position was written.
- Approximation: The Jacobians are those of the blend and leave out strain and contact. Unmet strain, contact and correctives are reported in the result. The strain solve and the sampled fields keep the bounds answered under `prepareMeshContact`. The surface follows the fields that the mesh declares. How near a fitted one lies to its skin is answered under `fitRegion`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The [public case](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) alternates a contact and the rest in one buffer and gets the same positions each time. The buffers of the strain solve and the expression are kept by the reader and overwritten at each use. The difference between the resolved and the driven weights is taken again for every target in each pose, and a pose without one adds nothing. The blend, the strain and the contact of a pose are each calculated once. The case of two readers cited above changes the weights under correctives and compares each step with a fresh reader. [src/internal/implicit-surface/prepareMeshContact.test.ts#a reader of positions that changes its expression after a strain solve answers as a fresh one](../../src/internal/implicit-surface/prepareMeshContact.test.ts#L1004) does the same on a strained skin, with driven and resolved weights changed apart.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.bakeInBetweens

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[bakeImplicitInBetweens](../../src/internal/implicit-surface/bakeImplicitInBetweens.ts) chooses the angles at which a sparse displacement is stored. The caller supplies the displacement, the tolerance and the limit. It runs the batch below with one domain and copies each result, so the calculation exists once.

The result is a list of angles with the shape change at each, which is a sampled shape and no motion, so it belongs to Geometry. When an angle is played stays with Kinematics. The displacement may come from any function of one angle, and the function names no part. Several domains with one evaluator are the request of `bakeInBetweensBatch`.

[src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#partitions ranges and bakes adaptive in-betweens individually and in lockstep batches](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L14) detects a needless sample of a linear displacement and a missed bend at three scales, and covers the refused ranges. [src/internal/implicit-surface/prepareImplicitContact.test.ts#bakes in-betweens that interpolation reproduces within a millimetre](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L907) bakes a contact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Every angle is sampled once. A limit of two asks for the two ends alone.
- Shape construction: None. Displacements are stored as the caller gives them.
- Spatial queries: None. Intervals are split along one angle.
- Coupling: The interval with the largest error is split first, so a small limit is spent where it helps most. [src/internal/implicit-surface/prepareImplicitContact.test.ts#returns the kept samples at the bake limit via worst-interval refinement](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L1090) checks a limit of three.
- Numerical decisions: [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#implicit work keeps angles finite and unique at the ends of binary64 intervals](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L574) checks the largest numbers, neighbouring numbers and the smallest ones.
- Approximation: Without a speed the quarter points, middle and onset estimate describe samples alone. [The limit control](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L467) checks the first sample's `missed` for each unresolved span. An unread span at the two-knot limit carries infinity. With displacement speed bounded by L and widest probe gap g, linear interpolation between neighbouring probes differs from the reader by at most 2t(1 − t)Lg ≤ Lg/2 at fraction t. Its difference from the kept chord is bounded by the greatest sampled error by convexity. Their sum bounds the whole span. [A transient between two probes](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L507) exposes the difference. [The hinge control](../../src/internal/implicit-surface/prepareImplicitContact.test.ts#L939) checks limits of eight and 64 against 1,001 readings. Its speed applies to the piecewise linear reference through those readings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call keeps nothing after it returns. Within one bake, the quarter points of an interval become the middles of its halves. Each result is copied before the next angle is sampled, because the caller may reuse its buffer. The batch below takes these copies as they are and does not copy them again. The answer depends on the arguments alone, so a changed displacement, tolerance or limit and its undo give what a fresh call gives. The [case with a bend, none and the bend again](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L428) covers an edit and its undo. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#a bake keeps its samples while its caller writes every answer into the same buffers](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L604) returns one buffer for every angle and compares the kept samples with closed ones.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.bakeInBetweensBatch

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[bakeImplicitInBetweensBatch](../../src/internal/implicit-surface/bakeImplicitInBetweensBatch.ts) bakes several angle ranges together and hands the angles of each step to the caller at once. [prepareHumanImplicitContact](../../../human/src/internal/self-contact/prepareHumanImplicitContact.ts) shares them among its workers. How they are evaluated stays with the caller.

[src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#lockstep wave baking matches independent per-spec bakes bitwise across chunk orders](../../src/internal/implicit-surface/prepareImplicitRegionIndex.test.ts#L446) detects an answer that depends on the order of evaluation. In Human, [packages/human/src/internal/self-contact/prepareHumanImplicitContact.sides.test.ts#reversed batch execution reproduces the synchronous bake bitwise](../../../human/src/internal/self-contact/prepareHumanImplicitContact.sides.test.ts#L153) checks the consumer. Its result on this source is outstanding. The caller states the tolerance and the limit of each range, and the operation adds no threshold and knows no body part. Human keeps `missed` on the samples that it reflects to the other side and lists each such span of both sides in the `missed` of its own result, with the joint, both angles, the error and the tolerance in metres. [prepareHumanSkin](../../../human/src/internal/skin-rig/prepareHumanSkin.ts) turns each entry into one note of `constructionDiagnostics`, with both lengths in millimetres. In Human, [packages/human/src/internal/self-contact/prepareHumanImplicitContact.sides.test.ts#unresolved hinge intervals survive reflection with a stationary and a moving knot](../../../human/src/internal/self-contact/prepareHumanImplicitContact.sides.test.ts#L206) checks the spans of both sides, and [packages/human/src/internal/skin-rig/prepareHumanSkin.test.ts#fresh and kept hinge contacts report measured and unknown intervals once per side](../../../human/src/internal/skin-rig/prepareHumanSkin.test.ts#L712) reads the notes. Their results on this source are outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A finished range asks for no more angles. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#implicit work partitions and requests only unresolved intervals once per angle](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L428) counts the requests of each range and compares it with its own bake.
- Shape construction: None.
- Spatial queries: None. The interval with the largest error is found by a scan of the pending ones.
- Coupling: Ranges share the calls and nothing else. Each range splits one interval in a step.
- Numerical decisions: A range that does not increase, overflows or has an end that is no number is refused before the first evaluation. An answer of another length than its request is refused. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#a batch refuses a step that is not answered by one displacement for each angle](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L630) checks answers that are too short and too long, in the first step and in a later one.
- Approximation: [The batch evaluator](../../src/internal/implicit-surface/bakeImplicitInBetweensBatch.ts) uses the speed of each range separately. A half-span drift within tolerance saves all three interior requests. Otherwise the bound above is evaluated for the whole span and for each child against its own chord. Outward sums and a product sign check guard the drift. [The threshold control](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L555) counts two, two and five reads just below, at and above tolerance and checks the residual for adjacent angles. Without speed the operation reports the sampled errors and estimated onset, with no guarantee between probes. [The onset control](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L484) checks both halves after the last split.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call keeps nothing after it returns. Samples of a step are copied, so the caller may reuse its buffers for the next one. Quarter points of a split interval serve its halves without a new request. The [counting case](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L428) covers a changed bend and its undo over eight and sixteen ranges. Each angle is asked for once, and an angle that rounds onto a sample takes that sample. The tolerance and the limit are read from the arguments of the call, so a changed one starts a new bake. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#a bake that its limit ends states the greatest error it read in every span above the tolerance](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L467) changes both for one displacement and compares every result with a closed one.

- satisfied: true
