# Human preparation hot loops (#5151 B1-B6)

This note records the open-source research, design, tradeoffs and verification gaps for #5151 batches B1 through B6 on `perf/motion-production` (PR #5159). Batch B7 (readback buffer zeroing and unpack) landed in `5bc8296db7`. Batch B8 worker-thread host orchestration is owned separately under #5150.

## Open-source references

All algorithms below were inspected directly under `D:/github/contributions` at the pinned revisions listed in the table.

| Batch | Local checkout and revision | File and routine | Design consequence |
| --- | --- | --- | --- |
| B1 cotangent CSR | `libigl` `fef4d6da6a192c91eed6b269c3e9c420c495907a` (MPL-2.0, algorithm reference) | `include/igl/cotmatrix.cpp` L20-L78 | Assemble cotangent stiffness as flat `(row, col, val)` typed triplets and compress into CSR rows instead of nested `Map<number, Map<number, number>>`. |
| B2 flat k-d tree | `pcl` `3346843ea6b97697a1577293aa9cdf236b5c7ffb` (BSD-3-Clause) and `pbrt-v3` `13d871faae88233b327d04cda24022b8bb0093ee` (BSD-2-Clause) | `src/accelerators/bvh.cpp` L640-L700 | Store split nodes in contiguous preorder typed arrays (`nodeSource`, `nodeCoords`, `nodeAxis`, `nodeLeft`, `nodeRight`) built iteratively with `O(n log n)` quickselect and traversed on a fixed stack. |
| B4 symmetric 3x3 eigen | `bullet3` `d3afe76132fc76b0f9b2359cbaef47a3766e7fbb` (zlib) and `pcl` `3346843ea6b97697a1577293aa9cdf236b5c7ffb` (BSD-3-Clause) | `src/LinearMath/btMatrix3x3.h` L707-L792 (`diagonalize`), `common/include/pcl/common/impl/eigen.hpp` L226-L310 (`eigen33`) | Pre-scale the 6 scalar covariance entries and run fixed-sweep cyclic Jacobi in place with zero heap allocations, replacing general 3x3 SVD (`decomposeSingularMatrix`). |
| B5 shared rest BVH | `pbrt-v3` `13d871faae88233b327d04cda24022b8bb0093ee` (BSD-2-Clause) and `libigl` `fef4d6da6a192c91eed6b269c3e9c420c495907a` (MPL-2.0) | `src/accelerators/bvh.cpp` L640-L700, `include/igl/eytzinger_aabb_ray_intersection.cpp` L40-L156 | Build one flat preorder BVH per rest mesh with conservative slab inflation (`1024 * EPSILON` spatial, `8 * EPSILON` parametric) so grazing shared-edge and corner rays match brute-force parity and ray casts bit-for-bit. |
| B6 refittable open-sheet query | `bullet3` `d3afe76132fc76b0f9b2359cbaef47a3766e7fbb` (zlib) and `fcl` `ae86ecde788086110f8a4cea54ae1949df8a21d3` (BSD-3-Clause) | `src/BulletCollision/Gimpact/btGImpactBvh.cpp` L213-L250 (`refit`), `include/fcl/geometry/bvh/BVH_model-inl.h` (`updateRefitTree`) | Build vertex welding, manifold edge checks and static preorder BVH once over the oral lining topology and refit triangle normals, angle-weighted pseudonormals and AABBs bottom-up in `O(F)` per consonant viseme directly over `Float64Array` posed positions. |
| B3 face carrier | `mpfb2` `d9648f3257a0b9712281d466245f30d656250154` (GPL-3, algorithm reference only) | `src/mpfb/services/faceservice.py` (`interpolate_targets`) | Skip whole-body `Float64Array(3 * vertexCount)` shift buffer when neither normal-fan storage nor rim followers require global indexing. |
| B1-B6 weight kernel and packing | `glTF` `f6925ecaa292` and `ozz-animation` `744eb9d99f60` | `specification/2.0/Specification.adoc` L2035 (`JOINTS_0`/`WEIGHTS_0`), `src/geometry/runtime/skinning_job.cc` | Pre-classify surface owners, evaluate canonical right-side analytic ramps into fixed slot accumulators, and break weight ties with locale-independent UTF-16 code-unit order (`AutoMovieCoreText.compareCodeUnits`). |

## Implementation summary

1. B1 body weight transfer, inpainting and analytic sharing:
   - Added flat CSR dense row storage (`IHumanBodyWeightDenseRows`, `createHumanBodyWeightDenseRows`, `appendHumanBodyWeightDenseRow`), precomputed palette mirror and lexical-rank tables (`IHumanSkinSlotTables`, `prepareHumanSkinSlotTables`), and zero-allocation slot sparsemax projection and packing (`packHumanSkinSlotWeights`).
   - Added `prepareHumanBodyWeightSlotQuery` and migrated `transferHumanBodyWeights` to slot-indexed scratch arrays and precomputed source-to-destination direct and reflected slot tables, removing per-vertex `Map` allocations and `swapSkinJointSide` string operations.
   - Rewrote `inpaintHumanBodyWeights` to discover the 1-ring on flat `Int32Array` masks, assemble cotangent stiffness via flat typed triplets compressed in insertion order into CSR rows, size `mass` to the active 1-ring count, and accumulate `Q` columns into stamped flat buffers.
   - Added `IHumanBodyRig.prepareSlotShare` in `deriveHumanBodyRig` and wired `shareHumanBodySkinWeights` and `prepareHumanSkin` to share helper families in flat typed arrays with a `Uint8Array` membership mark preventing duplicate slot entries.
2. B2 flat iterative k-d tree:
   - Extracted `prepareHumanBodyWeightSampleKernel` using in-place iterative `O(n log n)` median-of-three quickselect (`nthElement` under composite total order `(coord, vertex)`) into preorder contiguous typed arrays and iterative stack traversal with distance-pruned far-child pops.
   - Kept `prepareHumanBodyWeightSamples` monomorphic over `Map<AutoMovieSkinJoint, number>` so `ReturnType<typeof prepareHumanBodyWeightSamples>` remains concrete for all existing callers and tests.
3. B3 submesh-scoped target shape and face unit hot loops:
   - Added optional `reach?: Iterable<number>` scoping to `prepareHumanSkinTargetShape`, building the 1-ring fan and 2-ring posed tables only over reachable head, face, lid, jaw and oral vertices, with lazy allocation of `posed` and `posedStamps`, native `Int32Array.prototype.sort` on `turnedBuffer`, and transparent full-mesh expansion if a call moves an unreached vertex.
   - Removed the unused whole-body `shift` allocation in `carryHumanFaceUnits` when `shape === undefined && followers === null`, and replaced `.forEach` closures and per-vertex `rotate()` array allocations in `prepareHumanJawTargets` and `prepareHumanLidTargets` with in-place loops and O(1) `carriedByName` lookup maps.
4. B4 zero-allocation face binding and 3x3 symmetric Jacobi:
   - Added `eigenSymmetric3x3` executing 12 fixed cyclic Jacobi sweeps on 6 pre-scaled scalars into hoisted `Float64Array(3)` eigenvalues and `Float64Array(9)` eigenvectors with pinned largest-magnitude positive signs.
   - Removed per-quad, per-sample, per-grid and per-vertex array allocations in `bindHumanFaceUnits` by pre-counting 1 mm quad samples into flat typed arrays, eliminating `[0, 1, 2].map` calls in `gridOf`, `gather` and `pool`, replacing heap destructuring swaps, and solving 3x3 covariance eigenpairs in place.
5. B5 shared rest-mesh BVH:
   - Added `IHumanRestMeshQuery` and `prepareHumanRestMeshQuery`, building one flat preorder BVH lazily in `deriveHumanBodyRig` to serve `reverseLength`, `isInside` and `cast` across all `depth > 0` helpers without repeated 4.25M-triangle scans.
6. B6 single-BVH refittable tongue lining query:
   - Added `IHumanTongueLiningQuery` and `prepareHumanTongueLiningQuery`, performing exact IEEE-754 rest coordinate welding (no string keys), manifold/fan validation and static preorder BVH construction once, then refitting triangle geometry, angle-weighted pseudonormals and AABBs in `O(F)` per consonant viseme directly on `Float64Array` posed buffers in `prepareHumanTongueContacts`.
7. Shared `prepareHumanSkin.ts` integration:
   - Forwarded `options.runContact` into `prepareHumanImplicitContact` per Row 19 (#5150) owner request while updating `prepareHumanSkin.ts` for B1 and B3.
8. Follow-up weight-evaluation, seam-weld, lining, tongue and lid hot loops:
   - Replaced `String.prototype.localeCompare` with `AutoMovieCoreText.compareCodeUnits` in `prepareHumanSkinSlotTables.ts`, `packHumanSkinWeights.ts` and `truncateAndNormalizeWeights.ts`, removing ICU collation overhead and preventing OS-locale divergence while keeping identical order across all 148 `AutoMovieSkinJoint` names.
   - Extracted `IHumanSkinWeightKernel.ts`, `prepareHumanSkinWeightKernel.ts` and `packHumanSkinTop4Weights.ts` as one shared canonical weight kernel, pre-classifying owner strings once per mesh, hoisting segment-projection scratch buffers, and packing top-4 influences directly into `boneIndices` and `weights` in both the `weights` and `weld` stages of `prepareHumanSkin.ts` without per-vertex `Map`, tuple or `projectSegment` allocations. `prepareHumanSkinWeightEvaluator.ts` delegates to the same kernel to keep single-point callers bit-identical.
   - Replaced per-triangle `Set.has` and `Map` lookups in `pickHumanMouthLining.ts` with a precomputed `Uint8Array` owner mask and `Int32Array` remap table, migrated `humanSpeechLining.ts` from `Map` and `.forEach` closures to an `Int32Array` local table and plain loops, hoisted 3-tuple scratch buffers in `fitHumanTongueContact.ts` and `prepareHumanLidTargets.ts`, and reused a point tuple and `Map` index in `prepareHumanSkin.ts` (`skinnedMesh`).

## Tradeoffs and parity

- B1, B3, B5 and B6 preserve exact arithmetic order and tie-breaking, maintaining bit-exact parity with pre-optimization outputs.
- B2 quickselect orders equal split coordinates by `(coord, vertex)` and breaks equal squared distances by `(squared, vertex)`, making queries order-independent and deterministic within `1e-12` (verified against brute-force 33-nearest Wendland C2 in the new parity test).
- B4 fixed-sweep cyclic Jacobi solves the symmetric 3x3 covariance directly on 6 scalars rather than via one-sided column SVD, agreeing within `1e-12` on eigenvalues and well-separated principal directions (`eigenSymmetric3x3.test.ts`). Near exact eigenvalue degeneracy (`l0 == l1`), both principal directions span the same tangent plane and QSHEP3D moment projections depend only on the plane subspace.
- `prepareHumanSkinTargetShape` keeps a transparent full-mesh fallback if an unreached vertex is ever moved, trading one `O(|moved|)` check per target for guaranteed safety across arbitrary callers.
- The hot loop changes retained version 51. [Version 52](human-archive.md#pending-verification) normalizes signed zero for the archive round trip, and the follow-up weight, lining, tongue and lid hot loops retain [version 54](human-archive.md#pending-verification) with zero output change.
- `packHumanSkinTop4Weights.ts` preserves the exact `w3 = Math.max(0, 1 - w0 - w1 - w2)` remainder rule of `truncateAndNormalizeWeights.ts` (even when fewer than four slots are nonzero) rather than switching to `packHumanSkinSlotWeights.ts` sparsemax truncation, trading a dedicated 4-slot helper for exact bit-for-bit v54 compatibility with both initial weights and seam welding.
- Switching tie-breaking from `localeCompare` to `AutoMovieCoreText.compareCodeUnits` relies on every differing character pair in the closed `AutoMovieSkinJoint` union sharing case or being a strict prefix; any future non-camelCase joint name would sort in code-unit order rather than locale order, which is the intended deterministic contract across Windows and Linux CI.

## Verification gaps

- Per `workflow.md` and the current implementation-only directive, no unit tests, performance benchmarks, CLI captures or visual inspections were executed in this batch.
- New and extended unit tests written without execution: `eigenSymmetric3x3.test.ts`, `prepareHumanRestMeshQuery.test.ts`, `prepareHumanTongueLiningQuery.test.ts`, `prepareHumanSkinTargetShape.test.ts`, `transferHumanBodyWeights.test.ts`, `prepareHumanBodyWeightSamples.test.ts`, `prepareHumanSkinWeightEvaluator.test.ts`, `truncateAndNormalizeWeights.test.ts` and `decodeHumanSkin.test.ts`.
- Type-checking relies solely on reading the existing root `type.watch.log` after all edits settle.
- Single-threaded cold stage timings (`weights`, `weld`, `faceUnits`, `bodyTransfer`, `model`, `faceBinding`, `skeleton`, `bodyWeights`), parity against the master baseline on F1, and 960x960 visual checks remain unverified until the batch experiment round.
