# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.reflection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`reflection` forwards a plane to `src/internal/loft-solid/reflectAcrossPlane.ts#reflectAcrossPlane`, returning the place of a part reflected across that plane. It owns shared loft placement reflection in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only one reflected rigid place is requested; a fixed-size affine transform construction.
- Shape construction: Inapplicable; a placement/frame is constructed, not a mesh.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Plane origin/normal determine the reflection matrix and translation consistently.
- Numerical decisions: Binary64 affine reflection arithmetic; invalid/nonrepresentable planes refused by the helper.
- Approximation: Exact reflection in binary64; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh place value per call, no cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.turns

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`turns` forwards an axis and count to `src/internal/loft-solid/turnAboutAxis.ts#turnAboutAxis`, returning evenly repeated placements with the first as drawn. It owns shared rotational placement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: `count` rigid places are requested; one rotation per place around the axis.
- Shape construction: Inapplicable; places/frames only.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: Axis point/direction and the equal angular spacing including the first identity place are coupled.
- Numerical decisions: Binary64 axis-angle rotation arithmetic in `turnAboutAxis.ts`.
- Approximation: Exact uniform turns in binary64; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh place array per call, no cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.mesh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`mesh` closes a tree of lofted parts and combines them through `mesh`/`cutTree` in `src/geometry/solid/AutoMovieGeometryLoftAssembly.ts` with internal `src/internal/loft-solid/*` and `src/internal/loft-net/*` helpers, optionally using a mirror plane and tolerance face report. It owns shared lofted-body meshing in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one closed triangle mesh plus optional face-distance findings; a single non-self-crossing part is meshed along its sketches/rounds, while trees compose/share skins and contour once.
- Shape construction: Parts are lofted from sketches, combined by union/difference and meshed once; a mirror plane meshes one half and reflects it; tolerance reports face distance from the joined surface without changing the mesh.
- Spatial queries: Inapplicable at facade level; contouring/net indexing internally locates faces/places as required by construction.
- Coupling: Sketch details, part places, mirror plane, tolerance and tree topology are coupled into the output; tolerance must be positive finite (`checkTolerance`) or throws.
- Numerical decisions: Binary64 loft/contour arithmetic in the loft-solid modules; tolerance is used only for the reported face bounds, not to alter detail.
- Approximation: Mesh detail is governed by `detail`; the tolerance report proves/measures face distance and identifies places with no near face, explicitly not a full cover proof.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; the mesh is freshly produced and no global cache is used. Repeated queries use `prepareNet`/`carry`/`prepareField` explicitly.
- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`sample` forwards a sketch and station/share pairs to `src/internal/loft-solid/sampleLoftCharts.ts#sampleLoftCharts`, returning sampled cubic surface triples in input order/units. It owns shared loft chart sampling in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one triple per supplied pair; work is linear in pairs with a cubic evaluation each.
- Shape construction: Samples are evaluated from the sketch's lofted cubic charts; closed lofts wrap rows and mean chords handle turns as documented.
- Spatial queries: Inapplicable; direct chart evaluation.
- Coupling: Sketch charts/tips (`-1`, row-count wrap) and station/share pair coordinates are coupled; incomplete/out-of-sketch pairs throw.
- Numerical decisions: Binary64 chart interpolation in `sampleLoftCharts.ts`.
- Approximation: Interpolates the declared cubic loft surface; no additional approximation beyond its construction.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; output Float64Array is fresh per call, no cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareNet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareNet` composes the tree and builds `INet` via `cutTree`, `prepareLoftSkinNet`, `loftNetSource`, `loftNetLayout` and `loftChartDirections` in `src/geometry/solid/AutoMovieGeometryLoftAssembly.ts`. It returns the mesh plus vertices written as places on parts for later carry. It owns shared loft net preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One mesh and reusable net are requested; each part is lofted, composed and contoured once.
- Shape construction: Mesh and net share one composed/skinned body; the net records per-vertex part ownership/layout/directions and optionally source coordinates for change detection.
- Spatial queries: Net construction follows the same contour/composition index as `mesh`; tolerance face reporting is optional and validated positive finite.
- Coupling: Tree layout, mirror symmetry view, chart directions and face tolerance are coupled into `net`; `carry` consumes the same mirror/tree contract.
- Numerical decisions: Binary64 loft/contour data in the loft modules; `checkTolerance` rejects nonpositive/infinite tolerance.
- Approximation: Mesh detail uses the same sketch `detail` as `mesh`; tolerance only reports face bounds.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
`prepareNet` exists to reuse the mesh/net across later `carry` calls with changed part sizes/places; the returned `INet` holds owned arrays explicitly without global cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.carry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`carry` checks compatibility of a saved `INet` against a new tree and places its vertices on the new parts via `carryLoftSkinNet`, `findAddedLoftJoins`, `boundLoftFaces` and related helpers from `src/geometry/solid/AutoMovieGeometryLoftAssembly.ts`. It owns shared net carry in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests carried positions/normals/charts plus residual/pressed/join/lost findings; only changed parts are re-lofted/searched as needed.
- Shape construction: Triangle topology stays the saved net's; vertices move to the new composed/skinned body, and incompatibilities (mirror/layout/winding) return early without partial carry.
- Spatial queries: A tree index is prepared for the composed body to project vertices and check added/lost joins; tolerance face bounds are computed only when requested.
- Coupling: Tree layout/winding/mirror view, trace length, tolerance and net directions are coupled to compatibility and carry results; trace length mismatch throws.
- Numerical decisions: Binary64 residual distances and face-bound calculations; local residual does not establish same surface across folds and the doc/tool reports `pressed`/`lost` explicitly.
- Approximation: Carry reports residual/face/pressed/lost/add-join evidence rather than claiming global equivalence; with a tolerance `faces` names possibly-far faces.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The prepared `net` is reused across carries without rebuilding its topology; carried output is a new result with fresh position/normal/chart arrays, and no global cache is retained.
- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareField

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareField` composes the tree, breaks its skin and returns a field reader for signed distance, outward normal, part/station/share at a point using `arrangeLoftNodes`, `createLoftSolids`, `shareLoftSkin`, `readBody` in `src/geometry/solid/AutoMovieGeometryLoftAssembly.ts`. It owns shared loft field reading in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one reusable point field; lofts and composed/read structures are prepared once per composition.
- Shape construction: The field's distance and normal come from each part's cubic loft and joins; normal weights combine part normals at joins, and mean neighboring normals stand in at tips/flat folds as documented.
- Spatial queries: A prepared read cache (`prepareLoftReadCache`) supports repeated point queries without recomposing parts; normals are lazily read per solid in a local map.
- Coupling: Mirror view, chart coordinate (`chords` vs `columns` fractional column index), part ordering and join weights are coupled into the reported `part/station/share/distance/normal`.
- Numerical decisions: Binary64 nearest-point distance/normal for each part/join, scaled normal normalization; zero normal when contributions cancel.
- Approximation: Distance to each part differs from its cubic loft by at most one `detail` (plus rounding) as documented; chart interpretation rules are explicit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Preparation lofts and composes the body once; the returned closure reuses those structures and a per-call normal map across queries. No global cache exists.
- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareProjection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareProjection` composes the tree and returns a callable field plus `project` (ordered section intervals along a line) and `clear` (stand-alone placement check), using `arrangeLoftNodes`, `createLoftSolids`, `projectLoftSections`, `listLoftClearances` and lazy per-placement readers. It owns shared loft projection/preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a field with ordered section intervals and a bounded clear-ball query; parts are lofted lazily on first need, whole line reads use unsplit cells, and whole field reads add joined skin shares.
- Shape construction: Section intervals combine unsplit rulings of placements by union/difference and identify sheets including inside walls; `clear` answers only when the owner's placement stands alone in the ball.
- Spatial queries: `project` reads ordered line sections from the prepared cells; `clear` uses sketch bounds and placement clearance to skip further lofting until a candidate can contain the ball.
- Coupling: Mirror view, chart mode, part placements, `reach` and owner selection are coupled; negative reach throws, and `clear` checks both sketch bounds and a distance/rise bound before returning the alone field.
- Numerical decisions: Binary64 projection/section arithmetic; `clear` uses the part rise bound plus reach to certify the ball; singular sections flag ambiguity for independent isolation.
- Approximation: `clear` returns undefined when nothing is proven; `project` reports singular-section ambiguity; field distance/cubic deviation limits are documented rather than silently loosened.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The prepared closure lazily caches composed body, reading field, sketch bounds and per-owner stands in maps scoped to the returned object; parts are lofted once when first needed and reused thereafter. State is explicit in the prepared result, no global cache.
- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareDistance` prepares signed distance to a sketch or tree, negative inside, using `prepareLoftSolid`/`readLoftSolid` for sketches and `prepareReading` (`shareLoftSkin`, `composeLoftNodes`, `readBody`) for trees. It owns shared signed-distance preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a reusable signed-distance function; the sketch or composed tree is prepared once.
- Shape construction: Sketch distance comes from its cubic loft, while tree distance composes parts/joins/cuts with optional mirror symmetry as documented; signed distance is negative inside.
- Spatial queries: Prepared read cache and nearest scratch support repeated point distance queries without rebuilding.
- Coupling: Mirror view, tree joins and part geometry are coupled into the closure; distance error relative to cubic loft is one `detail` per part plus joins.
- Numerical decisions: Binary64 nearest-point signed distance in loft-solid readers.
- Approximation: Distance differs from cubic loft by at most one `detail` at most, documented; no hidden claim of exact offset surface.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned closure reuses its prepared solid/body/read cache for every query; scratch objects are reused within the closure. No global/hidden cache on inputs.
- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.reduce

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`reduce` forwards a sketch, tolerance and reduction options to `src/internal/loft-solid/reduceLoftSketch.ts#reduceLoftSketch`, dropping least-deviating sketches/points while curves through retained ones stay within tolerance. It owns shared loft sketch reduction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests kept row/point indices and moved places; greedy removal tests curve deviations against tolerance until a loft within twice tolerance plus slack passes.
- Shape construction: Dropped sketches/points are removed, retained curves rebuilt, and the resulting loft measured against every original sketch point; `mirror`, `pinned`, `prominence` and `slack` options constrain/reweight removal.
- Spatial queries: Inapplicable; greedy deviation measurements over the sketch's curves/points rather than spatial indexing.
- Coupling: Tolerance, symmetry/pinning/prominence/slack options and deviation measurements are coupled; if the fitted loft fails the old points, removals are undone down to none.
- Numerical decisions: Binary64 deviation measurements and fitting in `reduceLoftSketch.ts`; `Infinity` tolerance sets no limit as documented.
- Approximation: Reduction is explicitly approximate between fitted curves and dropped source points with the documented twice-tolerance/slack check; it reports kept indices/places rather than claiming identical surface.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; reduced sketch/measurements are local and no global cache is retained.
- satisfied: true
