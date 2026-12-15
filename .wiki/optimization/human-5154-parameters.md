# Live human shape editing on a fixed mesh

[Issue #5154](https://github.com/samchon/automovie/issues/5154) requires the rest mesh, morphs and skeleton to move together during a parameter edit. The [public entry point](../../packages/human/src/skeleton/AutoMovieHumanParametricShape.ts) uses the existing triangle connectivity and skin weights. The [renderer](sparse-morphs.md) applies the resulting positions, normals, joint transforms and morph deltas.

## From native fields to material coordinates

Mode A evaluates the analytic wall at each vertex's material station. In `e559717c2b`, the native adapter builds axes and scale profiles from skeletal lengths and tissue measurements. It pins the shoulder profile on the trunk, blends root measurements into limb profiles, reflects paired axes and carries the toes with forefoot stretch relative to the reference lengths. Leaving face and chest reliefs active lets them scale with the wall. An exclusion would freeze those vertices.

Trimming can remove either end of a surface. The skin normalizes stations over the vertices that survive. Mapping those coordinates back to the entire analytic axis displaces even vertices far from the cut.

The evaluator uses the first available station interval in this order.

1. Use the explicit owner domain.
2. Read the master's bounds extracted from the original realization coordinates.
3. Recover the interval by projecting neutral vertices onto the axis within the search domain. The solver brackets roots over 64 intervals and bisects for 44 steps. Two trimmed regression passes reduce the influence of boundary offsets.

Recovery lets masters without explicit bounds use the same evaluator. It adds preparation work. Compare recovered intervals against known bounds on trimmed curved and jointed surfaces.

When checking the edited surface, read the scaled ray at `atan2(b sin φ, a cos φ)` for depth and breadth ratios `a` and `b`. The original polar angle selects a different material point under unequal scaling. An arm chain that starts at the humerus has its first turn at the elbow. Only a chain with a separate shoulder turn can hold that turn fixed as the upper arm length changes.

The evaluator groups identical stations per owner during preparation. During a drag it computes one axis frame and one scale pair per distinct station. A ring can share those results across its vertices. A cut with unique stations gets no such savings. Check the call counts independently of the elapsed time.

## Blending and transporting edits

Quintic Hermite bands join the analytic surfaces with second-order continuity. Mode B adds weighted basis displacements sampled in material coordinates. The neutral path reuses the reference axes and skeleton. Check positions, normals and morph deltas for bit identity at the reference fields, including a reference with changed foot length.

The tangent transfer in `9b241776cd` selects two neighbours per active vertex and stores position deltas and displaced target normals in the neutral local frame. During an edit it reconstructs the deltas in the new frame. The normal stretch is the geometric mean of the two tangent stretches. Preparation validates both `target.positions` and non-null `target.normals` lengths on dense and sparse targets so truncated normal buffers fail immediately instead of propagating `NaN`. Passing `request.skeletonFrames === skeletonConfig.baseFrames` into `prepareHumanParametricShape` preserves `identity === true` and reuses the cached neutral skeleton update. Test rigid motion, uniform scale, normal length rejection, neutral reference identity and unit target normals separately.

## Skeleton checks

The [combined test run](https://github.com/samchon/automovie/actions/runs/49350451626) hit the 10-second setup limit. A stub that leaves the eye fixed cannot detect a missed cranial wall update. The [skeleton suite](../../packages/human/src/internal/parametric-shape/extractHumanNativeSkeleton.test.ts) in `403eaa2166` separates three comparisons.

| Quantity | Expected result |
| --- | --- |
| Unchanged chain frames against `AutoMovieHumanF1.nativeFrom` | Maximum origin and axis errors both equal zero. |
| Segment frames after the closed-form eye chamber shift | Maximum origin and axis errors both equal zero, including the eye. Vary `wall.headSkin` and require actual eye and head pivot motion. |
| Derived head and eye bone transforms | Allow at most 0.000001 m after millimetre conversion and parent-relative composition. |

Check that the head frame carries all three jaw landmarks together, including `facialJaw`. The 1.5 mm surface and caliper limit in the native adapter suite applies to a separate geometric comparison.

## Render rebind and contact transport

[prepareRebindableApplyPose](../../packages/render/src/internal/skeletal-pose/prepareRebindableApplyPose.ts) previously passed the cached template skeleton topology into `prepareResolvePose` on rebind. Because `indexSkeletonTopology` holds direct `IAutoMovieBone` references while `prepareApplyShape` replaces entries inside `patchedSkeleton.bones`, `resolve` and `helperLocals` kept reading template rest translations and rotations. Re-indexing the patched topology inside `rebind` restores rest translation and rotation updates for FK resolution, roll helpers and helper frames.

[prepareApplyShape](../../packages/render/src/internal/scene-assembly/prepareApplyShape.ts) snapshots incoming `restTransforms` before writing inverse binds, notifies every contact or strain part on rig rest updates (including unedited sibling parts bound to moved bones) and forwards `positions`, resolved `normals` and `morphDeltas` to [prepareRenderContact](../../packages/render/src/internal/skeletal-pose/prepareRenderContact.ts).

`prepareRenderContact` shares one immutable `AutoMovieCoreImplicitSkinning.prepareRegionIndex` across the template and its instances so drags never re-bake the 32x32x32 HRBF voxel grids. Each instance holds copy-on-write rest positions, rest normals, compact fixed-support morph target tables (selecting support indices from unquantized template targets to match `buildSparseMorphLayout` while quantizing stored strain normal deltas through `RGBA16F` half-float round-trip to match the shader) and patched skeleton references, then refreshes its projector lazily on the next `applyPose`.

When rest positions change on a contact mesh, [createTransportedRegionIndex](../../packages/render/src/internal/skeletal-pose/createTransportedRegionIndex.ts) bounds each region's template and live member vertices in its carrier bone rest frame to obtain a closed-form bone-local diagonal scale and center shift. Sampling `gridOf(r)` maps points back into template rest coordinates and scales gradients by the inverse diagonal, reducing to exact rigid carrier transport when bone-local bounds are unchanged and delegating verbatim to the base index when rest positions are untouched. `restSurfaceOf(r)` refits the static BVH and fast winding number multipole tree lazily per overlapping region, and [hasContactRegionOverlap](../../packages/render/src/internal/skeletal-pose/hasContactRegionOverlap.ts) lets contact-only meshes skip rebuilding `prepareMeshContact` on non-overlapping drag poses while clearing any prior contact offsets.

Bone-local diagonal scaling preserves contact bounds and isosurface scale across girth and limb-length drags without implicit HRBF re-bake, while extreme non-affine surface warping still waits for the commit-time re-bake in #5150. Rebuilding `prepareMeshContact` during an active overlapping pose on a 60k-vertex body still runs `prepareMeshContact`'s eager per-region restriction and `restExcess` scan; deferring those core loops remains a follow-on only if real-asset drag profiling exceeds 16.6 ms.

## Design references

The local checkouts under `D:/github/contributions` informed these choices.

| Source | Relevant operation |
| --- | --- |
| `anny` at `8f35dc2df1c4062fd2fae86734f9705de50c0c2b`, `src/anny/models/rigged_model.py` and `src/anny/skinning/skinning.py` | Update rest vertices and joint rest poses together on fixed connectivity before computing skinning transforms. |
| `mpfb2` at `d9648f3257a0b9712281d466245f30d656250154`, `src/mpfb/services/targetservice.py` and `humanservice.py` | Map body parameters to sparse vertex targets. |
| `makehuman` at `a8bc2d5` | Compare shoulder and forefoot motion under macrodetail changes. |
| `libigl` at `fef4d6da6a192c91eed6b269c3e9c420c495907a`, `include/igl/local_basis.cpp` | Construct a local frame from triangle edges and normals. |
| `MetaHuman-DNA-Calibration` at `8297ff1bd6f1692a6e221aa8395a66486e5a53c9`, `ScaleCommand.cpp` and `RotateCommand.cpp` | Transform target deltas with the neutral mesh. |
| `three.js` at `7817146e973c0c02deb8f854665f920e9d36a277`, `src/core/BufferGeometry.js` and `src/extras/DataUtils.js` | Accumulate area-weighted normals on indexed geometry and round-trip `RGBA16F` normal deltas between CPU subtraction and GPU addition. |
| `fcl` at `ae86ecde788086110f8a4cea54ae1949df8a21d3`, `include/fcl/geometry/bvh/BVH_model-inl.h` | Refit fixed-topology deformable BVH hierarchies bottom-up instead of rebuilding splits. |
| `bullet3` at `d3afe76132fc76b0f9b2359cbaef47a3766e7fbb`, `src/BulletCollision/Gimpact/btGImpactBvh.cpp` | Refit deformed triangle AABBs bottom-up on invariant topology. |
| `ozz-animation` at `744eb9d99f606eda849acb0b1204f7a3dc20bca1`, `src/animation/runtime/sampling_job.cc` | Gate cache refreshes on dirty state so unchanged reads reuse prepared evaluators. |

## Pending verification

The parameter, render contact, pose rebind and shape-update regression suites were authored without execution during the implementation batch and await the combined verification round, along with the [integrated performance and visual checks](performance-5159.md#skin-preparation-and-rendering). Run the owned human parametric unit suites via `pnpm --filter @automovie/human exec vitest run src/internal/parametric-shape/prepareHumanParametricShape.test.ts src/internal/parametric-shape/prepareHumanNativeModeAAdapter.test.ts src/internal/parametric-shape/prepareHumanTangentFrameTransfer.test.ts src/internal/parametric-shape/extractHumanNativeSkeleton.test.ts src/internal/parametric-shape/prepareHumanModeAEvaluator.test.ts src/internal/parametric-shape/prepareHumanModeBEvaluator.test.ts src/internal/parametric-shape/prepareHumanPortBandBlend.test.ts src/internal/parametric-shape/recoverHumanModeAStationDomain.test.ts src/internal/parametric-shape/syncHumanParametricSkeleton.test.ts`. Check that restoring the master reads typed buffers without materializing numeric arrays. During a drag on the actual master, count geometry realizations, body weight transfers and face bindings. Each count must stay at zero. Measure real 60k-vertex body drag latency in both neutral and overlapping contact poses against the 16.6 ms budget, and compare neutral and extreme length and tissue settings, including GPU readback parity within 1e-6 m after edits.
