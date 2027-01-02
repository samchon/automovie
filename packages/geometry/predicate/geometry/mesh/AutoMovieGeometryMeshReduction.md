# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.IPrepared.certify

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`certify` on the reader from [prepareCertifiedReduction](../../../src/internal/mesh-reduction/prepareCertifiedReduction.ts) checks a tier that somebody else made against the retained source. It decides geometry alone and takes no camera, attribute or material.

Render's `src/internal/model-lod/prepareCertifiedModelLod.ts` calls it for each entry of `authoredTiers` whose source has the geometry of the reader, with the error that the entry asks for. The entries are input of the public `AutoMovieRenderSceneLayout.prepareCertifiedModelLod`. Render uses the verdict to admit or drop the tier and asks `certifyAttributes` of the same reader about colour, UV and normals.

The tier may come from any tool, since only its source vertices and faces are read. The distances, locks and counts follow from the two surfaces, and no threshold depends on the subject. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#one reader gives each tier and certificate that a separate request gives` checks tiers of a ball that a plain reduction made without the reader's groups and locks, and `packages/render/src/internal/model-lod/certifiedModelLod.test.ts` checks hand-made fans over a flat grid.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A certificate holds two distances, a normal angle, counts, bounds and a digest. No mesh, ranking or mass is built. An invalid error, an empty tier, a foreign vertex or a lost lock returns before the source surface is read.
- Shape construction: Not applicable. The tier is compared as given.
- Spatial queries: Applied. A face found at the same place in both lists needs no search. The first other face builds one tree for its side, and the source tree stays with the reader.
- Coupling: Reviewed. Locks, forward and reverse distance are checked in that order, and the first failure ends the check. No unknown is shared.
- Numerical decisions: Applied. [certifyReducedMesh](../../../src/internal/mesh-reduction/certifyReducedMesh.ts) orders uncertain nearest faces by exact rational squares and rounds distances up. The normal angle is an arctangent of the cross and dot products of two unit normals. Its rounding is below 128 units of 2^-53 radians, about 1e-12 degrees, which the certificate's documentation states.
- Approximation: Applied. Both distances bound whole faces by a covering face, a projected cover or at most five subdivisions. A tier that cannot be proved is refused.

The control for work is the static form, which copies, hashes and packs the source and builds its tree for each of k tiers. The reader does each of these at most once and runs the same [certifyReducedMesh](../../../src/internal/mesh-reduction/certifyReducedMesh.ts) on the same values. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#one reader gives each tier and certificate that a separate request gives` compares both forms on three tiers at two errors, with groups and locks.

The control for accuracy is integer arithmetic in units of the least binary64 number. `src/internal/mesh-reduction/certifyReducedMesh.test.ts#encloses the distances of slivers and subnormal faces within one step` requires the forward distance of a sliver, a face of subnormal area and a face of subnormal coordinates to be the least number that is not below the true one. A limit one step lower must refuse each tier.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader keeps the packed faces, normals, boxes, source tree, base locks and the digests of geometry and locks. A further tier adds only its own surface and tree and a digest of two stored digests and the error. Each certificate gets its own copy of the bounds, so editing one cannot change the next. An edited source needs a new reader.

`src/internal/mesh-reduction/certifyReducedMesh.test.ts#reuses prepared source surface and BVH across retry certifications and preserves edit/undo parity` counts one source tree for two certificates and compares an edit and its undo.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.IPrepared.certifyAttributes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`certifyAttributes` on the reader from [prepareCertifiedReduction](../../../src/internal/mesh-reduction/prepareCertifiedReduction.ts) takes a tier, the numbers that source and tier carry on their vertices, and a limit for each stream. It answers whether every point of both surfaces keeps those numbers within the limits, how far a normal turns, and which source vertices lie beside a loss.

This is a static measurement between two surfaces, so it belongs to Geometry with the certificate of their distance. A stream is a list of rows with a size and a limit. The operation knows no colour, image or material, and the limits stay with whoever knows what the numbers show. Render's `src/internal/model-lod/prepareCertifiedModelLod.ts` holds the streams of a drawn buffer. Geometry's [findAttributeViolatingVertices](../../../src/internal/model-lod/findAttributeViolatingVertices.ts) holds those of a compiled mesh and takes its limits from the material. Both rest on [certifySurfaceAttributes](../../../src/internal/model-lod/certifySurfaceAttributes.ts).

The cases in `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts` ask for rows of one to four members on flat sheets, for places and normals on a ball, and for a tier that brings its own rows. One rule answers all of them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The reader first checks that a source surface exists, preparing its bounds and faces if needed. Without streams, [certifySurfaceAttributes](../../../src/internal/model-lod/certifySurfaceAttributes.ts) then returns before packing the tier or searching either surface. Only the named streams are read. No distance certificate, digest or mass is made. Refinement beyond the requested turn limit requires a stated slack.
- Shape construction: Not applicable. Both surfaces are compared as given.
- Spatial queries: Applied. A removed vertex and each piece ask one hierarchy for the nearest triangle. A triangle that both surfaces have is found by its vertices and passed over where the tier keeps the rows of the source.
- Coupling: Applied. The removed vertices come first, since one search for each refuses most tiers. The whole surfaces are compared only where all of them hold, the source first, and a loss there ends the comparison before the other direction.
- Numerical decisions: Reviewed. A corner within 64 units of rounding of a side lies on it, and the allowed distance grows by the same amount, so a flat tier passes at a distance of zero. [boundTurn](../../../src/internal/model-lod/boundTurn.ts) uses arctangents and leaves out the rounding of its products, about 1e-14 degrees.
- Approximation: Applied. [boundSurfaceAttributes](../../../src/internal/model-lod/boundSurfaceAttributes.ts) pairs a convex piece of one triangle with one triangle of the other surface. Streams are linear on both, so their greatest difference lies at a corner. The turn is bounded over the whole piece from its corners. The comparison cuts along the other triangle's sides and allows five halvings along each path. For F triangles across both surfaces, only the first 64F visits can split a piece. Each split adds two children to at most F initial pieces, so at most 129F pieces are checked. An unresolved required limit rejects the tier. A piece within the limits keeps its bound even if it misses the optional slack.

The control for a wrong admission is a square with its other diagonal. It keeps every vertex and lies in the same plane, so a comparison at vertices and `certify` both admit it. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#certifyAttributes refuses a turned diagonal that certify admits, up to the exact limit` calculates the change of the middle by hand and asks one part in 10^9 below and above it.

The control for the turn is a scan of all faces from sampled points. `#certifyAttributes admits tiers of a ball whose streams follow it and bounds every sampled turn` in the same file requires the certified turn to hold every sampled one and to stay near the greatest, for three tiers. `src/internal/model-lod/boundTurn.test.ts` samples angles over single pieces and requires the exact corner angle where one side is constant. `src/internal/model-lod/findAttributeViolatingVertices.test.ts#reads a bounded number of values for each triangle` bounds the reads for two sizes by the number of triangles, which comparing every pair of triangles would exceed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader hands over its packed source faces and indexes them for attributes once, at the first request that asks for any. All tiers, retries and streams share that index. A tier adds its own hierarchy and, for own rows, one copy of them. The distance certificate keeps a tree of another layout, whose exact search serves its own bound, so the two are built apart. Streams belong to the request. A changed colour therefore asks a new question of the same reader and prepares nothing on the source again. A changed place needs a new reader.

The ball case above repeats its first request after others and requires the same answer. All three public `certifyAttributes` cases passed locally, including `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#certifyAttributes compares the rows that a tier draws itself, on kept vertices too`, which checks reordered rows, conflicting duplicates and missing data. The separate reader comparison, both sheet read counts and all four `boundTurn` cases passed in the follow-up selection.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.IPrepared.reduceCertified

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`reduceCertified` on the reader from [prepareCertifiedReduction](../../../src/internal/mesh-reduction/prepareCertifiedReduction.ts) makes one tier for a surface error, or keeps the source and says why. Extra locks belong to that request alone.

Render's `src/internal/model-lod/prepareCertifiedModelLod.ts` asks for one tier per error, for any mesh that a set repeats: a tree, a chair or a wall panel. It then asks `certifyAttributes` of the same reader to hold colour within 1.5e-4 linear and UV within 1e-3 over both whole surfaces and to bound the turn of the normals, since those limits are Render's. Geometry's [prepareCertifiedModelLod](../../../src/internal/model-lod/prepareCertifiedModelLod.ts) asks for the parts of a whole model and passes the vertices whose attributes would change as extra locks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A source with too few expected uses returns bounds, lock count and digest without a surface, ranking or tree. Otherwise one candidate is made, and a second only after the first fails.
- Shape construction: Applied. A candidate keeps source vertices and changes connectivity alone. Open edges, group borders and stated locks stay.
- Spatial queries: Applied. All tiers and retries share the source tree. A candidate builds at most one of its own.
- Coupling: Applied. The retry halves the limit for collapses and keeps the requested error for the certificate. Collapses change shared neighbours, so each candidate starts from its own copy of the plane sums.
- Numerical decisions: Applied. Locks that lie outside the source, repeat or are already held do not raise the count. Distances are decided by the certificate.
- Approximation: Applied. Collapses test vertices and midpoints, so a curved face can exceed the error between them. The certificate decides over whole faces, and a failure keeps the source.

The control is one static request for each tier. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#one reader gives each tier and certificate that a separate request gives` compares both for five requests on a grouped ball, with and without extra locks, and repeats the first request after the others. `#a reader reads its source once for all unprofitable tiers of a sheet of %i` in the same file allows three passes over the positions for the first tier and none for three more, where separate requests read them again each time.

`#a refused first candidate gives way to one at half of the error` has a source whose first candidate passes at the tested midpoints and fails over the whole face. Hand calculation gives both candidates, and the answer must be the second, certified at the requested error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The first tier builds the surface and the initial [ranking](../../../src/internal/mesh-reduction/prepareReductionRanking.ts), and later tiers read both. Each candidate copies what it changes, so the order of the requests cannot matter. A request with extra locks copies the mask, hashes it alone and leaves the base mask and its digest as they were. The geometry is hashed once for the life of the reader. An edited source needs a new reader.

Each of these values is assigned at most once in `prepareCertifiedReduction`. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#one reader gives each tier and certificate that a separate request gives` overwrites the caller's arrays after preparation and asks for the first error again after four other requests.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.certify

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The static [certify](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.ts) takes a source mesh, one tier that keeps some of its vertices, an error and optional locks and face groups. It answers whether both surfaces lie within the error of each other over whole faces, with the two distances, the normal angle and a digest.

It serves a tier that some other tool or a plain `reduce` made, where nobody asks for a second one. The question concerns two static surfaces, so it belongs to Geometry. Pixels, colour and materials stay with Render.

The requested error, the locks and the two surfaces decide alone. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts` gives it a ball reduced too far, a bent square with its other diagonal, a triangle with a hole under overlapping faces and a strip missing at a border. One rule refuses each of them, and none has an exception of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Locks and digest come first, and a lost lock stops both distances. No mesh or mass is built.
- Shape construction: Not applicable. The tier is compared as given.
- Spatial queries: Applied. Boxes give distances rounded down, so no nearer face is skipped. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#prunes reduction witnesses in both directions despite opposing face order` limits the reads for 128 and 256 faces to a fixed number of passes. `src/internal/mesh-reduction/certifyReducedMesh.test.ts#builds each target BVH once on opposing face order and prunes visits well below N^2` counts trees, visits and tests.
- Coupling: Reviewed. A failed forward distance skips the reverse one.
- Numerical decisions: Applied. [prepareReductionSurface](../../../src/internal/mesh-reduction/prepareReductionSurface.ts) computes uncertain normals on an integer grid, and [exactTriangleWitness](../../../src/internal/triangle-geometry/exactTriangleWitness.ts) orders close distances exactly.
- Approximation: Applied. [measureProjectedCover](../../../src/internal/mesh-reduction/measureProjectedCover.ts) subtracts the covering faces, so faces that overlap cannot hide a hole. The case `#certifies geometric and projected mesh reduction separately with locked seams, flat zero-refinement, and unprofitable bypass (#8133)` in the same file refuses such holes, a missing strip and a turned diagonal.

The exact control is `src/internal/mesh-reduction/certifyReducedMesh.test.ts#encloses the distances of slivers and subnormal faces within one step`, which runs the function behind this form. It places one corner off the source plane by a width down to 2^-1035 and compares the squared distance in whole units of the least binary64 number. The reported distance must not lie below the true one, the next lower number must, and a limit one step lower must refuse the tier.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call prepares each surface once and builds at most one tree for each side. It borrows plain arrays for its synchronous duration and copies other buffers once. Nothing is kept, so an edit or its undo is read afresh. Several tiers of one source belong to the reader of `prepare`.

`src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#certify keeps plain-array and Float64Array digests identical and avoids plain Array.from copies` counts the copies. The case on opposing face order moves the source and back and compares the digests.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.certifyProjectedError

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[certifyProjectedError](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.ts) takes a geometric certificate and the numbers of one view, and says whether the picture error stays within a pixel limit. It reads no mesh, camera object or material.

Render's `src/internal/model-lod/selectCertifiedModelLod.ts` calls it for every tier, for perspective and orthographic cameras. That caller carries the lengths into the view by an upper bound of the placement's stretch. It now also widens the normal angle by an upper bound of the placement's condition number, because a scale that differs by axis turns normals apart. Geometry's [selectCertifiedModelLod](../../../src/internal/model-lod/selectCertifiedModelLod.ts) asks the same question for whole models.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A decision takes a few products from numbers at hand. No mesh, mass or tree is read.
- Shape construction: Not applicable. The answer selects an existing mesh.
- Spatial queries: Not applicable. Depth and extent are given.
- Coupling: Reviewed. Deformation is added before projection and lens error after both axes are combined. An orthographic view ignores depth.
- Numerical decisions: Applied. Every sum, product and quotient steps outward in [certifyProjectedMeshError](../../../src/internal/mesh-reduction/certifyProjectedMeshError.ts). A result near the limit, or one that met underflow or overflow, is decided by exact rational arithmetic.
- Approximation: Applied. The bound is conservative, and an unknown depth or a changed outline keeps the source.

The control is the projected length in integers, compared with the limit without a quotient. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#a pixel limit is admitted exactly from the projected error upward` sets nine neighbouring limits around that length for ten views. They include both projections, a deformation far below the rounding of the error, and depths of 2^-1000 and 2^1000. Each verdict must equal the exact comparison, and each reported length must bound the true one from above. Outward steps alone would refuse limits that the exact decision admits. `#certifyProjectedError refuses extreme focal lengths and NaN view inputs` in the same file covers the inputs that have no length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The geometric certificate is made once and serves every view. A moved camera costs one more decision and no new geometry, and returning to the first view gives the first answer, since the function reads only its two arguments and keeps nothing. Render builds its tiers once and calls this for each choice.

`src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#certifies geometric and projected mesh reduction separately with locked seams, flat zero-refinement, and unprofitable bypass (#8133)` puts one certificate through nine views.

`packages/render/src/internal/model-lod/certifiedModelLod.test.ts#honors meters-to-world scaling, zoom-between-choices, shading/motion/alpha/silhouette limits, excess promotions and preserves camera projection` checks the same two reductions through a camera change. At 58 m the 10 degree lens excludes the coarse tier alone. At 10 m a 45 degree view still admits the finer tier, while the 10 degree view excludes both at the same half-pixel limit.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepare](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.ts) takes a source mesh with its face groups, locks and expected uses and returns a reader for several certified tiers. Geometry owns it because the result depends on the surface alone.

Render's `src/internal/model-lod/prepareCertifiedModelLod.ts` holds one reader for each repeated mesh of a set, whatever the mesh shows. Films ask for these tiers in `src/internal/production-scheduling/prepareFilmEnvironmentDrawGroups.ts`, through `prepareEnvironmentDrawGroups.ts`. Geometry's [prepareCertifiedModelLod](../../../src/internal/model-lod/prepareCertifiedModelLod.ts) holds one for each distinct part of a model. The mesh can be open, closed or in pieces.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Preparation copies positions and indices and collects locks. Bounds, digests, surface, ranking and tree wait for the first request that reads them. No mass is computed.
- Shape construction: Reviewed. The source is neither welded nor reordered. Repeated positions therefore stay open edges and are locked, which keeps seams.
- Spatial queries: Applied. No tree is built here.
- Coupling: Reviewed. Open edges, group borders and stated locks merge into one mask before any candidate exists.
- Numerical decisions: Reviewed. [collectLockedVertices](../../../src/internal/mesh-reduction/collectLockedVertices.ts) compares group IDs as numbers, so negative, fractional and wide ones stay distinct. Locks outside the source are ignored.
- Approximation: Not applicable. Copies hold the given numbers.

The control is one static request for each of k tiers. It copies the source, collects locks, hashes the geometry and builds the surface, ranking and source tree k times. The reader does each once and runs the same functions on the same values, so each tier has the same result. The saving is every repetition beyond the first, for any k above one.

`src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#one reader gives each tier and certificate that a separate request gives` compares the two forms. `#a reader reads its source once for all unprofitable tiers of a sheet of %i` in the same file requires preparation to read each coordinate of the caller once and four tiers to read none of them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader owns its copies, so later edits to the caller's arrays cannot change it, and an iterator of locks is read once. Every derived value is assigned at most once and lives as long as the reader. No cache lies outside it. An edited source needs a new reader, and the old one stays valid.

Render makes its reader only for a profitable reduction at a positive finite error or an authored tier that matches its geometry. Its attribute check asks the same reader, which indexes the source for attributes once and builds one hierarchy for each tier. A change of material alone makes no new reader, since no material is an input.

`packages/render/src/internal/model-lod/certifiedModelLod.test.ts#decodes normalized positions and consumes locks only for requested profitable reductions` counts no coordinate or lock reads when generation is skipped. For two requested tiers one preparation decodes the source once and reads the locks once. Two separate requests repeat both passes and must supply the same certificates.

`src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#one reader gives each tier and certificate that a separate request gives` passes the locks as an iterator, overwrites the caller's arrays and still expects the tiers of the original mesh.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.reduce

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[reduce](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.ts), through [reduceMesh](../../../src/internal/mesh-reduction/reduceMesh.ts), selects source vertices and new faces whose surface stays within an error of every source vertex.

Human's `src/internal/model/bearGarments.ts` thins the skin that bears cloth with it. The certified reader uses the same `reduceMesh` for the repeated meshes of a set. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts` applies it to balls, dented balls, open sheets and two balls joined by a rod, by one rule.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A plain reduction builds one candidate and no certificate, tree or mass.
- Shape construction: Applied. Open and nonmanifold edges stay. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#a ball keeps some of its own vertices, stays closed and stays within each error, with no more vertices than a grid` pairs every directed edge and bounds the vertex count by a grid of the same error.
- Spatial queries: Applied. A collapse changes the ranks of its neighbours only. `#reduce ranks only local collapses across %i disjoint panels` in the same file allows 1 + 4n reads of one coordinate for n = 8 and 16 panels. A full rescan takes 1 + 2n(n + 1) and gives the same ranks.
- Coupling: Applied. Plane sums rank the collapses, and each removed vertex remembers the face that covers it, so later checks begin there.
- Numerical decisions: Applied. [surfaceProjectionError](../../../src/internal/surface-tree/surfaceProjectionError.ts) widens a distance by its rounding, and a result that overlaps the limit is decided exactly.
- Approximation: Applied. The operation promises the distance of source vertices only. `#no source vertex lies farther from the reduced surface than the error` measures that distance by a separate scan of all faces. Midpoint tests in the other direction guard the shape without promising a bound, and a caller that needs one uses the certified operations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call owns its neighbour lists, plane sums, work arrays and queue, and leaves nothing behind. Collapses change them in place, so nothing is prepared twice within the call. Human's `installGarmentWear.ts` keeps the reduced skin in the compiler's `human.bearing` query, keyed by the wearer and the deviation, so an unchanged wearer is not reduced again.

`src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#reduce bounds collapse coordinate reads across N and 2N sheets and matches fresh across edit and undo` raises a vertex, keeps it, lowers it again and compares the result with a fresh reduction.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.reduceCertified

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The static [reduceCertified](../../../src/geometry/mesh/AutoMovieGeometryMeshReduction.ts) takes a source mesh, one error, and optional locks, face groups and expected uses. It returns a thinner surface with a certificate for both directions, or the reason why the source stays.

It serves a mesh that needs one coarser form. `reduce` holds the source vertices to the error but promises nothing between them, and `prepare` keeps a reader for further tiers. The result depends on the surface and the stated limits alone, so Geometry owns it. The caller states how often it will use the tier, since Geometry cannot know that.

One rule serves unrelated shapes. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts` reduces flat sheets with a seam between two groups, a ball with a locked contact and a sloped sheet a thousand kilometres from the origin. Edges, groups and distances decide what stays, never the subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. An unprofitable request computes bounds, locks and digest alone. `src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#reduceCertified skips surface work below the reuse threshold for %i rows` allows it three passes over the positions, which a profitable request exceeds.
- Shape construction: Applied. At most two candidates are made, and a repeated one is not certified again.
- Spatial queries: Applied. One source tree serves both directions and the retry.
- Coupling: Reviewed. The retry changes the collapse limit alone and is certified at the requested error.
- Numerical decisions: Applied. [packReductionFaces](../../../src/internal/mesh-reduction/packReductionFaces.ts) refuses incomplete triples and foreign indices before narrowing them. Group IDs are compared as given.
- Approximation: Applied. Both distances must hold on the original surface.

`src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#group numbers of any kind keep the seam between two groups` compares negative, fractional and wide group numbers with the groups 0 and 1 on one sheet. Pairs that agree after narrowing to 32 bits must still keep the seam, and one group alone must lose it. `#a refused first candidate gives way to one at half of the error` in the same file expects the second candidate, whose source and tiers are calculated by hand.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Digest, locks, bounds, surface, ranking and source tree are each made once and shared by the first candidate and its retry. Nothing outlives the call. Several tiers of one source belong to the reader of `prepare`.

`src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts#Certify geometry and projected error separately before mesh reduction` counts one read of each coordinate and index and compares the digest after an edit and its undo.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.IWork.reserve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/geometry/mesh/AutoMovieGeometryMeshReduction.ts` accepts a scratch owner for `reduce`. Compiler's `src/internal/session/part-model/partWearerQueries.ts` supplies it to the wearer contact query. The caller accounts for remapped input and retained output. `src/internal/mesh-reduction/reduceMeshWithWork.ts` holds the reducer's typed scratch until its phase finishes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. For V vertices and I source indices the first hold is 4(2I + I/3 + 4V) + 5V + 8(11V + 3) bytes. `reduceMesh` owns the face arrays, heads, four vertex tables, changes and weights. `findOpenVertices` owns the flags and `fillQuadrics` writes eleven coefficients per vertex. No mass is requested.
- Shape construction: Applied. `prepareReductionRanking` reserves another 24V bytes only for extreme coordinate rescaling. Ordinary inputs avoid that full copy. `reduceMesh` reserves its chain and quadric buffers only on first use.
- Spatial queries: Inapplicable to the hold. No witness or pruning decision depends on remaining capacity.
- Coupling: Applied. `reduceMeshWithWork` releases the reduction holds before the 4V byte slot table of `compactReduced`. Overlapping those phases would retain an extra 4V bytes at peak.
- Numerical decisions: Applied. Byte counts use integer typed-array widths. Allocation refusal propagates before the requested store is built. The callback has no geometric tolerance or sign calculation.
- Approximation: Inapplicable. Reservations do not select a different reduction error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

In `src/internal/mesh-reduction/reduceMeshWithWork.ts`, `unwind` pops each acquired release once in reverse order. Its nested `finally` reaches older holds even if the release for scaled positions throws. The scale copy is unique to `prepareReductionRanking`. In `reduceMesh.fillHole`, only a star of at most 24 faces needs the 192-byte packed chain. Larger stars use `chainStar`'s map. A first successful hole distribution needs 88 bytes for eleven coefficients. Subsequent uses share these two buffers within the invocation. At most four holds precede compaction. Compaction acquires its own 4V bytes only after the other holds unwind.

Compiler's `src/internal/session/part-model/partWearerQueries.ts` owns the remapped input and adopts or releases the returned rows. Geometry retains no scratch after return or refusal. A fresh request uses its own positions and indices, with zero additional index builds or mass evaluations for the observer. These holds account for typed scratch alone. The ordinary star lists, heap, maps and retained outputs require separate accounting for whole-query memory.

- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.IWork.debit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The wearer contact query in Compiler's `src/internal/session/part-model/partWearerQueries.ts` passes the active job's work owner into `reduce`. `src/internal/mesh-reduction/reduceMeshWithWork.ts` separates logical operations from the source bytes traversed. Compiler charges the optional index remap separately.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Source traversal charges each input view's byte length once, or eight bytes per ordinary numeric element. With V vertices and I indices the initial operation charge is 3V + I. No mass or appearance evaluation occurs.
- Shape construction: Applied. `src/internal/mesh-reduction/reduceMesh.ts` charges heap removals, star visits, local link comparisons and distance evaluations. Locked vertices skip candidate ranking. An all-boundary triangle avoids all ranking steps and adds only 3 + 2×3 compaction steps to its initial twelve. A four-face fan with one unlocked centre adds four incident faces, one removal and six incident faces for its first collapse against a two-face rim vertex. On replacement, `replace` charges each original rim list at lengths two then one, twelve entries across four vertices.
- Spatial queries: Applied. `holds` charges the removed witnesses and each tested face of the reverse edge search. For F replacement triangles, each of at most 3F edge probes reads at most F triples and stops at a reverse edge. `meetsTri` and `meetsEdge` charge the current witness count before scanning it. `distance` charges each actual projection once, including one that needs an exact fallback. Debits never choose a witness.
- Coupling: Applied. `reduceMeshWithWork` charges V + 2K for compaction of K retained indices after ranking ends. An exception prevents later phases without changing the surviving topology on successful calls.
- Numerical decisions: Inapplicable to output arithmetic. `reduceMesh` receives the same error and input coordinates with or without the observer.
- Approximation: Inapplicable to the counters. Each callback receives a logical step count or the source stream size. Rescaling uses reserved scratch and does not introduce a second source stream. The counts give no bound on individual arithmetic instructions, map probes, temporary heap usage or elapsed time. Those require separate measurements.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A single call to `reduceMeshWithWork` performs one ranking and one compaction. It does not rerun the reduction to estimate work. The job owns the mutable debit totals. Repeating a query that reaches this routine incurs fresh source and operation charges, whereas reuse above it avoids the call entirely. No geometric calculation is cached on the work owner.

- satisfied: true
