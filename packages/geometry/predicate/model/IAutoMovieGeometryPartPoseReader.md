# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.pose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`pose` declares evaluating requested ports and controls at absolute control values, implemented by `src/internal/part-model/preparePartReader.ts#preparePartReader`. It resolves only requested port ancestors and controls, checks control names/ranges/latches, and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only requested public port frames and control values plus ordered findings are produced.
- Shape construction: No shape is built; link frames compose from the compiled kinematic tables at the supplied coordinates.
- Spatial queries: Only ancestors of requested ports and targets of requested controls are evaluated; unrelated branches are skipped and rest ports reuse prepared rest frames.
- Coupling: Controllable directions, follower laws and latches are coupled in `resolveCoordinates` so requested values respect constraints with prior-state latch hold rules.
- Numerical decisions: Link transforms and joint ranges use binary64 arithmetic; ball coordinate ordering and range checks follow the documented conventions.
- Approximation: No approximation; poses follow the compiled kinematic law and report out-of-range or conflicting writes as findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared reader retains compiled tables and per-call coordinate/plan maps; repeated pose calls without edits reuse the compiled layout without rebuilding, and no global cache exists. Later poses may supply `from` for latch history; unrelated branches incur zero traversal.

- satisfied: true

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.linkFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`linkFrame` declares evaluating one internal link's model-space transform at supplied control values, returning null for unknown links and reporting no findings; implemented by `src/internal/part-model/preparePartReader.ts#preparePartReader`. It reads only that link's ancestor closure and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the link transform or null is produced.
- Shape construction: No shape is constructed; links compose from compiled rest and joint transforms.
- Spatial queries: Only the named link's ancestors and follower closure are collected, so unrelated branches are not traversed.
- Coupling: Link ancestor closure and active follower laws are coupled in a cached plan per link so results agree with `linkFrameResult`.
- Numerical decisions: Transform composition and law evaluation use binary64; out-of-range or omitted values show only in the result API without findings.
- Approximation: No approximation; evaluation follows the compiled kinematic law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Link plans are computed once per link and reused across calls; rest frames and compiled data are retained per reader and reused without rebuilding. No hidden global cache exists.

- satisfied: true

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.linkFrameResult

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`linkFrameResult` declares evaluating one internal link's model-space transform with attached coordinate and reference findings, implemented by `src/internal/part-model/preparePartReader.ts#preparePartReader`. Unknown links return null with a reference finding, and no volume, mass or inertia is computed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the link transform or null plus ordered findings are produced.
- Shape construction: No shape is constructed; link frames derive from compiled kinematic data.
- Spatial queries: Only the named link's ancestor set is collected and planned.
- Coupling: Link plans and active laws are coupled so findings correspond to the evaluated coordinate closure.
- Numerical decisions: Transform arithmetic uses the prepared binary64 kinematic helpers; out-of-range or omitted controls are reported as findings.
- Approximation: No approximation; the compiled kinematic law is evaluated directly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Per-link plans and compiled rest data are retained for reuse; each query creates only call-local coordinate maps. No hidden module cache exists.

- satisfied: true

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.solids

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`solids` declares returning all physical collision shapes posed at the supplied control values, implemented by `src/internal/part-model/preparePartReader.ts#preparePartReader`. It updates only demanded shape/link data and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the posed collision shape list and ordered findings are returned.
- Shape construction: Shape entries and formed-solid evaluators are prepared lazily on first solids demand; changed links re-place shapes with cached relative transforms instead of rebuilding shape geometry.
- Spatial queries: Only shape targets and their ancestor links are evaluated; unchanged parts reuse stored shapes.
- Coupling: Formed-solid evaluators, link poses and shape transforms are coupled so each returned solid is the posed version of its part.
- Numerical decisions: Shape placement uses binary64 rigid transforms; invalid/range coordinates are reported as findings.
- Approximation: Shapes follow the compiled solids and forms; no additional approximation is added by the reader.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared solids, formed evaluators and per-entry placed shape caches are reused across repeated poses when source shapes and link frame are unchanged; layers retain the prepared data across calls and no hidden global cache exists.

- satisfied: true

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.webs

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`webs` declares evaluating all compiled drawn-only webs at the supplied control values and notifying updated strips, implemented by `src/internal/part-model/preparePartReader.ts#preparePartReader`. It reads only web anchor links and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the web mesh map and ordered findings are produced, with update callbacks for changed strips.
- Shape construction: Web evaluators are prepared lazily once per reader; each pose interpolates anchor points from their link frames and rebuilds only changed web mesh strips.
- Spatial queries: Only links named by web anchors and their ancestors are evaluated.
- Coupling: Web anchor links, strip topology and posed link frames are coupled in the evaluator so updates reflect changed anchors only.
- Numerical decisions: Anchor and vertex positions use binary64 transforms; update callbacks are deferred until all webs publish.
- Approximation: Web meshes interpolate the authored anchor grid as defined by the web descriptor; no hidden fitting beyond that.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Web evaluators are prepared once per reader and retain prior strip states so only changed anchors rebuild; a callback may pose the same reader safely before updates are published. No global cache is used.

- satisfied: true

# src/model/IAutoMovieGeometryPartPoseReader.ts#IAutoMovieGeometryPartPoseReader.driveInertia

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`driveInertia` declares a standalone requested computation of carried mass, center of mass and rotational inertia about one named public joint control, implemented by `src/internal/part-model/preparePartReader.ts#preparePartReader`. It reads compiled moments/mass items for the driven subtree only, returning findings for unknown or non-joint controls, and is the explicit mass/inertia query allowed by the contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the total mass, combined centre of mass and axis inertia (or mass for a slide) of the driven link subtree are produced.
- Shape construction: No shape is constructed; the moments index is built lazily from published moments or deferred mass items when first demanded.
- Spatial queries: No spatial query is performed; subtree links are gathered from compiled link children and moments are summed with parallel-axis terms about the joint frame.
- Coupling: Joint axis direction, joint frame, subtree links and compiled moments are coupled in one query so inertia is about the requested axis at the joint origin.
- Numerical decisions: Sums and tensor projection use binary64; slide axes return total mass, zero mass returns zero load, and inertia rotation is realized only when needed.
- Approximation: Rigid-body inertia follows the parallel-axis theorem and principal-moment rotations exactly for the compiled parts; no approximation added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The moments index and computed load per driven coordinate are cached on the reader after first calculation so repeated queries reuse them; deferred masses are placed once per link and removed, with no cross-request hidden cache.

- satisfied: true
