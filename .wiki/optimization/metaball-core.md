# Metaball evaluation and extraction

Use one [version-one field](../../packages/interface/src/geometry/IAutoMovieMetaball.ts) per part that can move independently. Keep the coefficients in metres. A radius locates the end of the support. With strength 8 the visible radius of an isolated element is smaller by a factor of √2. Adding positive neighbours moves the boundary.

Call [AutoMovieCoreMetaball.prepare](../../packages/core/src/geometry/AutoMovieCoreMetaball.ts) again after an edit. The previous reader retains its own coefficient snapshot. Sample density and the analytic derivative on the prepared reader. A stationary sample has no normal. A stationary sample at density one makes the boundary singular.

## Cost and provenance

[Blender 93044e114a5](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/blenkernel/intern/mball_tessellate.cc#L397-L427) evaluates a compact cubic on a hierarchy of support boxes. Core differentiates the positive spherical kernel in radius-normalized coordinates and builds its existing median hierarchy once. Sorting by stable key before partitioning fixes ties. A query visiting all supports costs O(n). The hierarchy and snapshot retain O(n) data.

The extractor rejects unsafe grid products before visiting eight-cell tiles. The nearest and farthest point of each support relative to a box bound its contribution. Empty tiles skip all corner sampling. The cell count includes skipped cells. The evaluation budget includes interval queries, centre probes, lattice samples and normals at interpolated crossings.

Each cube uses the six tetrahedra along its low-to-high diagonal. [libigl fef4d6da6a](https://github.com/libigl/libigl/blob/fef4d6da6a192c91eed6b269c3e9c420c495907a/include/igl/marching_tets.cpp#L39-L90) illustrates how a shared edge identifies one crossing. Core enumerates the two sign groups directly. The lower lattice ID and the three axes that change identify each edge across tiles. A zero axis mask reserves the lattice vertex itself. Each tetrahedron contributes at most two triangles.

The byte budget charges 4 KiB of fixed work, 256 bytes per cached lattice point, 512 per indexed vertex and 2048 per face including inspection. These are storage estimates for JavaScript arrays, maps and inspection records. They exclude the prepared reader and cannot cap the host heap. Vertex, face, cell and query limits apply independently. All extraction caches are local to the call.

## Coverage and failures

Inspect the result before accepting its mesh. A budget error names the exhausted limit. An empty level or singular crossing needs a coefficient or sampling change. A failed mesh inspection discards the mesh. A coverage failure may retain a diagnostic mesh for comparison.

Uniform corner signs can hide a disconnected component. The extractor bisects uncertain boxes up to twelve times and checks each element centre against its nearest lattice sample. Bisection changes only the coverage decision. It creates no hanging nodes. Decrease spacing if ambiguity remains.

In a mixed cell the [six tetrahedra](../../packages/core/src/internal/metaball/marchMetaballCell.ts) can bridge separate lobes along three axis edges, three face diagonals or the body diagonal from the low corner. Each interior pair belongs to the cell starting at its lower endpoint. A single ball needs no such check because its interior is convex. Exterior pairs do not join lobes.

For each support, squared distance along a segment is convex in its parameter. The farther endpoint bounds the minimum contribution on the segment. Taking the farthest coordinate on each axis independently would include unrelated corners of the enclosing box. Sum the endpoint bounds and bisect the segment at most twelve levels when the sum cannot prove continuity. Charge each interval to the same evaluation budget as the box queries. The face and body diagonal cases in the [regression suite](../../packages/core/src/geometry/AutoMovieCoreMetaball.test.ts) await execution in the integrated round.

The [gap regression](../../packages/core/src/geometry/AutoMovieCoreMetaball.test.ts) exposed a traversal error in [the unit run on `f796e7be90`](https://github.com/samchon/automovie/actions/runs/49408271926/job/152076252136). The [earlier analysis](core-repair.md#field-coverage) missed the first failing diagonal. Within a tile the extractor visits z layers, then y rows, then x columns. At 0.6 m spacing the linear interpolant reaches density one outside both supports on the diagonal from (−0.6, −0.6, −1.2) to (0, 0, −0.6). This happens before the edge from x = 0.6 to 1.2 m at y = z = 0, where density falls below one at x = 0.8 m.

The first missing normal stops triangulation and discards all components. Coverage checks continue under the remaining evaluation and memory budgets. A stationary point at density one or an exhausted budget still stops traversal. [Blender’s `vertid`](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/blenkernel/intern/mball_tessellate.cc#L956) refines the crossing with `converge`. Core keeps the [linear interpolation](https://github.com/libigl/libigl/blob/fef4d6da6a192c91eed6b269c3e9c420c495907a/include/igl/marching_tets.cpp#L170-L177) to preserve vertex positions and the sampling cost of resolved meshes.

The mesh checks use the core nanometre weld, two-face incidence, connected vertex fans, directed edge balance, signed volume and strict self-crossing predicates. They describe the sampled geometry. A narrow feature inside a mixed tetrahedron can still escape these checks. Compare regenerated and observed surfaces in both directions and inspect component counts and required clearances before accepting a fit.

## Work per field and cell

[Field evaluation](../../packages/core/src/internal/metaball/evaluateMetaball.ts) follows the compact cubic in [Blender 93044e11](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/blenkernel/intern/mball_tessellate.cc#L397-L427). Both readers visit supports in the same order. Only a gradient request consumes the prepared derivative factor. A scalar query on the exact threshold repeats the traversal to test stationarity during extraction. Each output vertex still requests its normal.

[Extraction](../../packages/core/src/internal/metaball/extractMetaball.ts) shares density by exact centre and nearest-point coordinates for the peak pass. Cache entries use the corner allowance of 256 estimated bytes each, up to the remaining budget. It drops this map before grid allocation. A full cache leaves other points uncached. Each logical query still consumes one evaluation. With enough space, coincident centres on the lattice need one field traversal, even when separated in the input order. Distinct points can still visit all supports.

The [16 sign patterns](../../packages/core/src/internal/metaball/METABALL_SECTIONS.ts) follow the lookup principle in [libigl fef4d6da](https://github.com/libigl/libigl/blob/fef4d6da6a192c91eed6b269c3e9c420c495907a/include/igl/marching_tets.cpp#L51-L81). Core preserves its own tetrahedron order and quad diagonal. One reusable array holds eight corners per active cell. [Inspection](../../packages/core/src/internal/metaball/inspectMetaballMesh.ts) shares the corner weld across edge counts and fan checks. Self-contact retains its own physical vertex identity rules.

[Peak budgets](../../packages/core/src/internal/metaball/extractMetaball.test.ts), [all 256 cube masks](../../packages/core/src/internal/metaball/marchMetaballCell.test.ts) and [weld reads](../../packages/core/src/internal/metaball/inspectMetaballMesh.test.ts) have deterministic work limits. These new checks and runtime performance remain unverified.
