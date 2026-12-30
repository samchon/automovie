# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.fitRegion

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns fitting a compactly supported Hermite RBF implicit field (`IAutoMovieImplicitRegion | null`) to a skin region's rest vertices and normals via farthest-point sampling and joint-end culling (Vaillant et al. 2013 section 4.1) in [fitImplicitRegion.ts](../../src/internal/implicit-surface/fitImplicitRegion.ts) for any articulated skinned mesh without body-part-specific rules. Earlier checks passed in [AutoMovieGeometryImplicitSkinning.test.ts](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts) (earlier results, Geometry 6354/6354 and focused cases `43/43`).

[evaluateHumanContactFieldTask](../../../human/src/internal/self-contact/evaluateHumanContactFieldTask.ts) calls [fitImplicitRegion](../../src/internal/implicit-surface/fitImplicitRegion.ts). Samples use an origin relative to the first point and require a positive support radius. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) counts membership reads and rejects too few sites. A translated, nearly singular cloud still needs an independent fit residual.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `fitImplicitRegion.ts`; reads region membership once (`membershipReads === countA` in `AutoMovieGeometryImplicitSkinning.test.ts`), subsamples only `samples` vertices by farthest-point sampling, and returns `null` immediately when `< 4` vertices remain or the system is singular.
- Shape construction: Reviewed and applied; builds a smooth compactly supported implicit field matching rest vertex positions and unit normals across scales `1e-3, 1, 1e3`.
- Spatial queries: Reviewed and applied; farthest-point sampling selects well-spaced sites in a linear pass over `membershipReads === countA` without building a 3D mesh BVH.
- Coupling: Reviewed and applied; solves the HRBF interpolation linear system once per region at rest rather than per posed frame.
- Numerical decisions: Reviewed and applied; previously verified scale invariance (`1e-3, 1, 1e3`), `< 4` vertices `null` refusal, and exact parity against an independent fresh fit (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Approximation: Reviewed and applied; the HRBF fits a subset of rest sites. The fit has no caller-supplied deviation bound. Independent residual measurements away from the sites are due.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`fitImplicitRegion.ts`). Builds one rest HRBF field when new or invalidated (`1` build with `membershipReads === countA`, `0` rebuilds when retained and valid via `prepareRegionIndex` across `count = 8, 16` alternating poses) and matches fresh fits identically (`AutoMovieGeometryImplicitSkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareContact

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing implicit-skinning contact projection (`IProjectContact`) over fitted regions, carriers, and contact pairs in [prepareImplicitContact.ts](../../src/internal/implicit-surface/prepareImplicitContact.ts), pushing vertices invaded by a neighbouring region's posed field onto the crease (minus `clearance`) by Newton steps without affecting non-invaded vertices. Earlier checks passed in [AutoMovieGeometryImplicitSkinning.test.ts](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts) (earlier results, Geometry 6354/6354 and focused cases `43/43`).

[prepareImplicitContact](../../src/internal/implicit-surface/prepareImplicitContact.ts) passes the optional index to [prepareImplicitRegions](../../src/internal/implicit-surface/prepareImplicitRegions.ts). Instances share rest distances. The overlap gate accounts for rounding of the transformed bounds and [prepareImplicitGridLookup](../../src/internal/implicit-surface/prepareImplicitGridLookup.ts) falls back to the field when packed samples overflow. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) checks rest inactivity, pole separation and finite motion. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#prepares only demanded skin regions and reuses a refitted winding tree](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L357) checks grid demand and signed distance. Tangent overlap and grid overflow still need direct comparisons.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareImplicitContact.ts`; evaluates each region's rest field value once during preparation, checks posed field-bound overlap per listed pair before scanning vertices, and projects only invaded vertices returning sparse ordered shifts (`0` shifts at rest, exact `pushed` shifts when overlapping across scales `1e-3, 1, 1e3`).
- Shape construction: Reviewed and inapplicable; sparse posed vertex projection.
- Spatial queries: Reviewed and applied; prunes non-overlapping region pairs and out-of-bounds vertices using posed field bounds before evaluating HRBF fields or posed triangle entry tests.
- Coupling: Reviewed and applied; uses damped Newton projection onto the two-field crease stopping `clearance` short of intersection (`gap >= 1e-3 * scale`).
- Numerical decisions: Reviewed and applied; previously verified opposing-pole clearance, finite outputs, nonpositive/infinite deviation and negative clearance refusals, and exact edit/undo parity across `count = 8, 16` alternating poses (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Approximation: Reviewed and applied; the grid uses the supplied deviation budget for the fitted field. The initial surface fit requires a separate residual comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareImplicitContact.ts`). Precomputes rest carrier inverses, per-vertex rest field values, and region vertex lists once when new or invalidated (`1` build) and reuses them across `count = 8, 16` alternating overlapping/rest pose probes with `0` rebuilds and exact parity against `pushed` and `atRest` (`AutoMovieGeometryImplicitSkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareMeshContact

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing full mesh strain and implicit-contact projection (`IMeshContact`) over a skinned `IAutoMovieMesh` and rest skeleton in [prepareMeshContact.ts](../../src/internal/implicit-surface/prepareMeshContact.ts), sharing pair-independent region queries through optional `options.index` (`IRegionIndex`) and optionally skipping morph-target scattering (`skipTargets`) without caller-specific rules. Earlier checks passed in [AutoMovieGeometryImplicitSkinning.test.ts](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts) (earlier result `43/43`).

[restoreHumanSkin](../../../human/src/internal/skin-rig/restoreHumanSkin.ts) retains [prepareMeshContact](../../src/internal/implicit-surface/prepareMeshContact.ts). Its region restriction is lazy and shared, while each placement owns its pose buffers. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) counts member requests through multiple instances and compares alternate poses with a fresh placement. Mixed strain and contact after an edit still need a consumer comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareMeshContact.ts`; accepts `options.index` reading `membersOf` exactly twice during preparation (`requests === 2`) and `0` times across `count = 8, 16` alternating poses, accepts `options.skipTargets`, and produces sparse `IDisplacement` or full `IMeshPlacement` on demand (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Shape construction: Reviewed and applied; preserves rest/posed correspondence and vertex ordinals across scales `1e-3, 1, 1e3`.
- Spatial queries: Reviewed and applied; relies on posed overlap gates (`IDisplacement.regions`) and lazy `IRegionIndex` queries (`requests === 2` total).
- Coupling: Reviewed and applied; separates shared read-only mesh preparation (`prepareMeshContact`) from per-instance mutable workspaces (`instantiate`, `instantiatePositions`) and optional external `corrected` offsets.
- Numerical decisions: Reviewed and applied; previously verified opposing-pole clearance `>= 1e-3 * scale`, finite coordinates, and exact fresh parity (`fresh.instantiate()(overlappingBones) === sparse`, `AutoMovieGeometryImplicitSkinning.test.ts`).
- Approximation: Reviewed and applied; inherits HRBF region field accuracy and strain tolerances.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareMeshContact.ts`). Shares lazy pair-independent region queries explicitly through caller-passed `IRegionIndex` (`requests === 2` at preparation, `0` additional `membersOf` reads across `count = 8, 16` alternating `skin`, `project`, and sparse `instantiate` poses), isolates mutable scratch inside per-instance workspaces, and matches fresh `prepareMeshContact` identically (`AutoMovieGeometryImplicitSkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareRegionIndex

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing a lazy, pair-independent per-mesh region query index (`IRegionIndex`) in [prepareImplicitRegionIndex.ts](../../src/internal/implicit-surface/prepareImplicitRegionIndex.ts) so rest HRBF fields, watertight surfaces, region triangles, vertex welds, and seam geodesics compute at most once across multiple `prepareMeshContact` preparations on one mesh. Earlier checks passed in [AutoMovieGeometryImplicitSkinning.test.ts](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts) (earlier results, Geometry 6354/6354, spatial cases `24/24` and focused cases `43/43`).

[prepareImplicitRegionIndex](../../src/internal/implicit-surface/prepareImplicitRegionIndex.ts) retains member lists, seams and triangle membership. [carryFittedContact](../../src/internal/implicit-surface/carryFittedContact.ts) reads original seams while the moved surface supplies the updated geometry. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#prepares only demanded skin regions and reuses a refitted winding tree](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L357) counts triangle reads and compares a winding refit with a fresh query. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#retries failed skin preparations without publishing an incomplete index](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L411) forces a failed first preparation and then checks membership and closure. An interior-only edit and undo still need an independent surface comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareImplicitRegionIndex.ts` (earlier spatial results `24/24` and `43/43`): defers weld/network and grid construction until first demand and retries interrupted setup scans cleanly; at `n = 8, 16`, empty/disconnected queries dropped from `672` coordinate reads (`n = 8`) and `1` grid build to `0`, while demanded queries perform two topology passes once and `1` demanded grid build.
- Shape construction: Reviewed and applied; produces bit-identical rest fields and region closures to standalone `prepareMeshContact` across refit and undo (earlier result `24/24`).
- Spatial queries: Reviewed and applied; indexes demanded region triangles and seam geodesics lazily once per mesh (`0` reads/grids on empty/disconnected inputs, `1` demanded grid across retained factories, `requests === 2` shared `membersOf` calls in `AutoMovieGeometryImplicitSkinning.test.ts`).
- Coupling: Reviewed and applied; decouples mesh-intrinsic rest topology from pose-pair contact selection.
- Numerical decisions: Reviewed and applied; matches unindexed `prepareMeshContact` across refit and undo and recovers cleanly from interrupted setup (earlier result `24/24`).
- Approximation: Reviewed and applied; shares HRBF deviation parameters with `prepareContact`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Explicit caller-owned `IRegionIndex` object in [prepareImplicitRegionIndex.ts](../../src/internal/implicit-surface/prepareImplicitRegionIndex.ts) with zero global, `WeakMap`, input-attached, or argument-passed caches. Earlier checks passed in `AutoMovieGeometryImplicitSkinning.test.ts` (earlier results `24/24` and `43/43`): `0` reads and `0` grid builds on empty/disconnected inputs, two topology passes once, `1` demanded grid when new or invalidated, `0` rebuilds with retained factories across `count = 8, 16` alternating poses, refit, and undo, and safe retry after interrupted setup.

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.partitionRange

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns partitioning `[0, count)` into balanced contiguous half-open slices (`IWorkRange[]`) in [partitionImplicitRange.ts](../../src/internal/implicit-surface/partitionImplicitRange.ts) for batched or parallel skinning/baking work distribution without caller-specific rules. Earlier checks passed in [AutoMovieGeometryImplicitSkinning.test.ts](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts) (earlier result `43/43`).

[src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#partitions ranges and bakes adaptive in-betweens individually and in lockstep batches](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L14) checks that adjacent pieces meet exactly, include both boundaries and balance their lengths. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#implicit work partitions and requests only unresolved intervals once per angle](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L428) also checks the partitions used with adaptive requests. A public caller supplies the range and number of workers. No retained partition state is needed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `partitionImplicitRange.ts`; computes contiguous integer slice boundaries in `O(ranges)` time, respecting floored `maxRanges >= 1` and `minGrain >= 1` across `count = 8, 16` and `n = count - 1, count, count + 1, 2^32 + count` (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; index range partitioning.
- Spatial queries: Reviewed and inapplicable; 1D integer partitioning.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; verifies exact contiguous sum `n`, floored `maxRanges`/`minGrain`, and balanced slice widths `max - min <= 1` even past 32-bit integers (`2^32 + count`, `AutoMovieGeometryImplicitSkinning.test.ts`).
- Approximation: Reviewed and inapplicable; exact integer partition.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless pure helper with zero global, `WeakMap`, input-attached, or argument-passed caches (`partitionImplicitRange.ts`). Builds no spatial, loft, winding, or skin index and produces deterministic balanced contiguous partitions previously verified across `count = 8, 16` and `2^32 + count` (`AutoMovieGeometryImplicitSkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshContact.instantiate

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMeshContact.instantiate` binds an independent mutable sparse-projection workspace (`IProjectMeshContact`) to one prepared mesh contact so callers can evaluate poses or corrective bakes without aliasing scratch buffers across instances. Earlier checks passed in [AutoMovieGeometryImplicitSkinning.test.ts](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts) (earlier result `43/43`).

[prepareMeshContact.instantiate](../../src/internal/implicit-surface/prepareMeshContact.ts) creates a projector, restricts only needed regions and reads resolved weights for the remaining correction. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) checks projection across scales and stable member demand. Independent instances with overlapping residual targets need comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; shares immutable rest regions and topology from `IMeshContact` while allocating per-instance working buffers once at instantiation (`requests === 2` total `membersOf` reads, `0` per pose across `count = 8, 16` poses in `AutoMovieGeometryImplicitSkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; workspace instantiation.
- Spatial queries: Reviewed and applied; reuses prepared region indices and overlap gates.
- Coupling: Reviewed and applied; isolates mutable per-instance workspaces from shared read-only mesh data.
- Numerical decisions: Reviewed and applied; previously verified exact parity between independent instances (`other(bones) === sparse`), rest zero-displacement, and fresh `prepareMeshContact` (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Approximation: Reviewed and applied; inherits `prepareMeshContact` accuracy.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses immutable rest regions and shared `IRegionIndex` from `IMeshContact` across `count = 8, 16` alternating overlapping/rest poses with `0` index rebuilds (`requests === 2`), keeping mutable scratch buffers strictly instance-local across separate `instantiate()` handles with zero global, `WeakMap`, input-attached, or argument-passed caches and exact fresh parity (`AutoMovieGeometryImplicitSkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshContact.instantiatePositions

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMeshContact.instantiatePositions` binds a full posed-surface CPU reader (`IMeshPlacement`) writing posed `[x, y, z, ...]` positions and optional 3x3 skin Jacobians directly into caller-owned `Float64Array` buffers. Earlier checks passed in [AutoMovieGeometryImplicitSkinning.test.ts](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts) (earlier result `43/43`).

[restoreHumanSkin](../../../human/src/internal/skin-rig/restoreHumanSkin.ts) obtains a placement from [instantiatePositions](../../src/internal/implicit-surface/prepareMeshContact.ts). The two callbacks share one prepared offset reader and own their pose state. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) rejects truncated position buffers. Interleaved placements with distinct correctives need comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; writes directly into caller-owned `positions` and optional `jacobians` buffers without reallocating full mesh vertex arrays per pose, skipping Jacobian computation when `jacobians` is omitted and throwing `RangeError` on undersized buffers (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; workspace instantiation.
- Spatial queries: Reviewed and applied; reuses prepared region contact structures (`requests === 2`, `0` additional reads across `count = 8, 16` poses).
- Coupling: Reviewed and applied; pairs `skin` and `project` on one shared instance.
- Numerical decisions: Reviewed and applied; previously verified opposing-pole clearance `>= 1e-3 * scale`, exact rest restoration, and `RangeError` buffer-length validation (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Approximation: Reviewed and applied; inherits `prepareMeshContact` accuracy.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shares immutable rest regions from `IMeshContact` across `count = 8, 16` alternating overlapping/rest placements with `0` index rebuilds (`requests === 2`), writing directly into caller-owned `Float64Array` buffers with zero global, `WeakMap`, input-attached, or argument-passed caches and exact edit/undo parity (`AutoMovieGeometryImplicitSkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshPlacement.skin

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMeshPlacement.skin` samples the mesh's base skinning before strain and contact projection into a caller-owned `positions` buffer so fitting controls and callers compare pre-contact vs post-contact surfaces on identical inputs. Earlier checks passed in [AutoMovieGeometryImplicitSkinning.test.ts](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts) (earlier result `43/43`).

[createHumanSkinInstance](../../../human/src/internal/skin-rig/createHumanSkinInstance.ts) can fill the posed array using [instantiatePositions.skin](../../src/internal/implicit-surface/prepareMeshContact.ts). The placement resolves driven weights and rest offsets for the requested pose. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) checks buffer size and finite output. A nonzero fold plus an overridden weight needs a direct vertex oracle.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; skips strain solving, HRBF contact projection, and Jacobian computation when only base skinned positions are requested, writing directly into caller-owned `positions` and refusing undersized buffers with `RangeError` (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; vertex skinning pass.
- Spatial queries: Reviewed and inapplicable; linear vertex blend.
- Coupling: Reviewed and applied; shares exact skinning math with `project` and `prepareSkinMeshInto`.
- Numerical decisions: Reviewed and applied; previously verified across scales `1e-3, 1, 1e3`, `count = 8, 16` alternating poses, and undersized-buffer `RangeError` refusal (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Approximation: Reviewed and inapplicable; exact base skinning formula.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses prepared skin bindings across `count = 8, 16` alternating poses with `0` rebuilds (`requests === 2`), writing directly into caller-owned `Float64Array` buffers with zero global, `WeakMap`, input-attached, or argument-passed caches and exact edit/undo parity (`AutoMovieGeometryImplicitSkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshPlacement.project

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMeshPlacement.project` reconstructs the driven surface, applies strain solving, adds optional expression weights (`resolved`), projects implicit contact into caller-owned `positions` (and optional `jacobians`), and returns any unmet strain `IMiss` diagnostic. Earlier checks passed in [AutoMovieGeometryImplicitSkinning.test.ts](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts) (earlier result `43/43`).

[instantiatePositions.project](../../src/internal/implicit-surface/prepareMeshContact.ts) reads the displacement from the supplied posed coordinates, then applies the residual between driven and resolved weights in the same corrected frame. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#fits implicit HRBF regions, prepares shared region index, projects contact and mesh contact across scales](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L139) checks pushed coordinates, invalid lengths and repeatability. A retained corrected frame with a changed resolved weight still needs comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; reuses `driven` directly when `resolved` is omitted, skips computing `9 * V` linear skin Jacobians when `jacobians` is absent, writes in place into caller-owned buffers, and refuses undersized buffers with `RangeError` (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Shape construction: Reviewed and applied; updates posed vertex coordinates while preserving mesh topology and vertex ordinals across scales `1e-3, 1, 1e3`.
- Spatial queries: Reviewed and applied; relies on posed region-pair bound checks (`requests === 2`, `0` additional region lookups across `count = 8, 16` poses).
- Coupling: Reviewed and applied; orders driven strain solve before expression addition and contact projection cleanly.
- Numerical decisions: Reviewed and applied; previously verified opposing-pole clearance `>= 1e-3 * scale`, finite coordinates, exact rest restoration (`Array.from(placedBuf) === restPositions`), and `RangeError` validation (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Approximation: Reviewed and applied; inherits HRBF contact and strain-solver tolerances.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses instance-scoped scratch buffers and immutable rest regions from `IMeshContact` across `count = 8, 16` alternating overlapping/rest poses with `0` rebuilds (`requests === 2`), preserving vertex ordinals in place with zero global, `WeakMap`, input-attached, or argument-passed caches and exact edit/undo parity (`AutoMovieGeometryImplicitSkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.bakeInBetweens

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns adaptive in-between angle selection for pose-driven sparse corrective displacements in [bakeImplicitInBetweens.ts](../../src/internal/implicit-surface/bakeImplicitInBetweens.ts), keeping both endpoints and splitting intervals adaptively until quarter-point and midpoint linear interpolation errors fall within `tolerance` (up to `limit` samples) without caller-specific rules. Earlier checks passed in [AutoMovieGeometryImplicitSkinning.test.ts](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts) (earlier result `43/43`).

[bakeImplicitInBetweens](../../src/internal/implicit-surface/bakeImplicitInBetweens.ts) snapshots each callback result before another angle can overwrite it. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#partitions ranges and bakes adaptive in-betweens individually and in lockstep batches](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L14) checks quarter-point error or exhaustion of the sample budget. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#implicit work keeps angles finite and unique at the ends of binary64 intervals](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L467) counts unique representable angles and rejects invalid inputs before evaluation. A callback returning one reused sparse workspace needs a direct comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `bakeImplicitInBetweens.ts`; samples each unique angle at most once (`!seen.has(angle)`), stops at `limit`, and splits only intervals exceeding `tolerance`, matching `bakeInBetweensBatch` across `count = 8, 16` and `bend = 0, 1, 0` (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; adaptive 1D corrective keyframe baking.
- Spatial queries: Reviewed and inapplicable; 1D adaptive interval subdivision.
- Coupling: Reviewed and applied; decouples adaptive angle refinement from how each sparse displacement is solved (`sample`).
- Numerical decisions: Reviewed and applied in `midpoint.ts` and `bakeImplicitInBetweens.ts`; preserves strictly increasing unique finite angles at binary64 extremes (`[MAX_VALUE/2, MAX_VALUE]`, `[-MAX_VALUE, -MAX_VALUE/2]`, `[1, 1 + EPSILON]`, `[0, 2 * MIN_VALUE]`, `[0, 4 * MIN_VALUE]`) without midpoint overflow or duplicate collapsed endpoints (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Approximation: Reviewed and applied; enforces piecewise-linear interpolation error `<= tolerance` at checked quarter-points and midpoints up to `limit`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`bakeImplicitInBetweens.ts`). Caches evaluated angles locally within one bake so quarter-point checks reuse samples as split endpoints without calling `sample` twice at the same angle (`!seen.has(angle)`, exact edit/undo parity across `bend = 0, 1, 0` in `AutoMovieGeometryImplicitSkinning.test.ts`, earlier result `43/43`).

- satisfied: false

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.bakeInBetweensBatch

[Public definition](../../src/skinning/AutoMovieGeometryImplicitSkinning.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns lockstep multi-spec adaptive in-between baking (`bakeImplicitInBetweensBatch`) in [bakeImplicitInBetweensBatch.ts](../../src/internal/implicit-surface/bakeImplicitInBetweensBatch.ts) so independent joint-angle domains batch their ready wave angles into shared `evaluateWave` calls without caller-specific rules. Earlier checks passed in [AutoMovieGeometryImplicitSkinning.test.ts](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts) (earlier result `43/43`).

[prepareHumanImplicitContact](../../../human/src/internal/self-contact/prepareHumanImplicitContact.ts) supplies ordered waves to [bakeImplicitInBetweensBatch](../../src/internal/implicit-surface/bakeImplicitInBetweensBatch.ts). The chord and onset estimate use the represented angular fractions. Each wave is retained before the next one. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#implicit work partitions and requests only unresolved intervals once per angle](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L428) counts requests and compares standalone output. [src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#implicit work keeps angles finite and unique at the ends of binary64 intervals](../../src/skinning/AutoMovieGeometryImplicitSkinning.test.ts#L467) checks adjacent doubles and subnormals. A rounded asymmetric onset still needs a separate reference.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `bakeImplicitInBetweensBatch.ts`; collects ready angles across active specs into lockstep waves, drops converged or limit-2 specs immediately (`requested[i].size === (i === 0 ? 2 : 5 + 4 * (row.length - 2))`, `row.length === (i % 2 && bend ? 5 : 2)` across `count = 8, 16`), never re-samples any angle, and aborts before calling `evaluateWave` on `NaN` domains (`calls === 0` in `AutoMovieGeometryImplicitSkinning.test.ts`).
- Shape construction: Reviewed and inapplicable; batched adaptive 1D baking.
- Spatial queries: Reviewed and inapplicable; lockstep wave refinement.
- Coupling: Reviewed and applied; preserves bit-exact parity with independent `bakeInBetweens` calls across `count = 8, 16` and `bend = 0, 1, 0`.
- Numerical decisions: Reviewed and applied; uses overflow-safe `midpoint.ts`, preserves wave ordering, and rejects `NaN` domains before evaluating any wave (`AutoMovieGeometryImplicitSkinning.test.ts`).
- Approximation: Reviewed and applied; enforces the identical quarter-point and midpoint `tolerance` stopping criterion as `bakeInBetweens`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`bakeImplicitInBetweensBatch.ts`). Reuses per-spec quarter-point samples as split endpoints across lockstep waves (`!requested[i].has(angle)`), drops converged specs immediately, and matches independent `bakeInBetweens` across `bend = 0, 1, 0` edit and undo (`AutoMovieGeometryImplicitSkinning.test.ts`, earlier result `43/43`).

- satisfied: false
