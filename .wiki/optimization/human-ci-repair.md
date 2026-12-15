# Human CI geometry, archive and jaw precision repair (#5148, #5152, #5154)

On [PR #5159](https://github.com/samchon/automovie/pull/5159) revision `0d8b3aeaf3` ([unit run 49385631704, job 151995796554](https://github.com/samchon/automovie/actions/runs/49385631704/job/151995796554)), `@automovie/human` failed three unit tests across three independent root causes. This page records the causes, open-source references, design choices, tradeoffs and remaining batch verification items.

## Tangent-frame morph delta transport (#5154)

[prepareHumanTangentFrameTransfer.test.ts](../../packages/human/src/internal/parametric-shape/prepareHumanTangentFrameTransfer.test.ts) failed on axis-aligned anisotropic scaling (`sx = 1.44`, `sy = 0.64`) of a triangulated XY grid. [prepareHumanTangentFrameTransfer.ts](../../packages/human/src/internal/parametric-shape/prepareHumanTangentFrameTransfer.ts) selected the longest projected 1-ring edge as the neutral tangent, which picked a 45-degree diagonal on a quad grid, and applied diagonal scaling `diag(s_T, s_B)` without the off-diagonal shear in that rotated basis.

The repair replaces the two-edge basis with a deduplicated, sorted 1-ring least-squares tangent-plane deformation gradient `D = [d_T, d_B]` and an exact closed-form 2D polar orthonormal frame `(T_1, B_1)` in `(N_1)^perp`:

1. Preparation builds a deterministic neutral orthonormal frame `(T_0, B_0, N_0)` per active vertex, projects neutral 1-ring edges onto `(T_0, B_0)`, inverts the 2x2 Gram matrix `G_0` when `det(G_0) > 1e-12 * trace(G_0)^2`, and stores dual weights `(alpha_i, beta_i)^T = G_0^-1 [x_i, y_i]^T` in flat CSR typed arrays.
2. Live evaluation projects live 1-ring edges onto `(N_1)^perp`, accumulates `d_T = sum alpha_i q_i` and `d_B = sum beta_i q_i`, extracts the polar frame `T_1 = normalize(d_T + (d_B x N_1))` and `B_1 = N_1 x T_1`, computes the symmetric stretch eigenvalues in closed form, clamps them to `[0.1, 10.0]` while preserving eigenvectors, and sets `s_N = sqrt(lambda_1_c * lambda_2_c)`.
3. Position deltas reconstruct as `c_T d_T + c_B d_B + (s_N c_N) N_1` and displaced target normals reconstruct in `(T_1, B_1, N_1)` so pure anisotropic stretch introduces zero normal-frame twist.
4. Vertices with rank-deficient neutral 1-rings fall back to minimal-angle parallel transport (`rotateTangent`) at unit scale; full live collapses fall back to `rotateTangent` at `0.1`.

Alternative rejected: adding one scalar shear term `k = (a_1 - s_T a_0) / b_0` to the two-edge pair `(u_v, w_v)` fixes planar affine maps but keeps triangle-index tie-breaking symmetry defects, single-edge noise on curved seams and spurious normal-frame twist under anisotropic stretch.

## Octahedral I16 normal fold bijection (#5148)

[skinOctahedralNormal.test.ts](../../packages/human/src/internal/skin-rig/archive/skinOctahedralNormal.test.ts) failed on the folded border pair `[-2, 32767]` versus `[2, 32767]`. Both [skinOctahedralNormalDecode.ts](../../packages/human/src/internal/skin-rig/archive/skinOctahedralNormalDecode.ts) and [decodeOctahedralNormals.ts](../../packages/human/src/internal/skin-rig/archive/decodeOctahedralNormals.ts) divided signed 16-bit integers by `32767` before computing `z = 1 - |ox| - |oy|` left-to-right, rounding `1 - |ox|` at 53-bit precision and leaving opposite `+-1.734829355095214e-18` residuals after the fold.

Because normalization `v / ||v||` is homogeneous of degree zero, both decoders now clamp to `[-32767, 32767]`, compute `iz = 32767 - |ix| - |iy|` and apply the lower-hemisphere fold in exact integer units before normalizing and canonicalizing `-0` to `+0`. [skinOctahedralNormalEncode.ts](../../packages/human/src/internal/skin-rig/archive/skinOctahedralNormalEncode.ts) stays unchanged.

## Jaw weight precision and viseme_PP lip separation

[cutHumanMouth.test.ts](../../packages/human/src/internal/head/mouth-construction/cutHumanMouth.test.ts) failed `viseme_PP` lip separation at `0.040027 mm` against the `0.04 mm` (`2 * HUMAN_MOUTH_CLOSED`) limit. Commit `4c17cfa08c` switched stored skin weights in [compactHumanSkin.ts](../../packages/human/src/internal/skin-rig/compactHumanSkin.ts) from `Float32` to `U16` (`1 / 131070` rounding step), which ran after [prepareHumanJawTargets.ts](../../packages/human/src/internal/skin-rig/prepareHumanJawTargets.ts) inverse-skinned `viseme_PP` against unquantized `Float64` jaw weights. Because upper and lower rim vertices have different jaw shares, post-hoc weight quantization drifted their posed separation by 27 nm.

A second latent hazard affected full-height adult heads (`y ~= 1.55 m`, where binary32 ULP is `2^-23 ~= 119.2 nm`): binary32 compaction of rest positions alone widens a `0.040000 mm` lip fissure to `0.040054 mm`.

The repair aligns target baking with the stored compact representation without weakening any test or tolerance:

1. [quantizeSkinWeightRowU16.ts](../../packages/human/src/internal/skin-rig/archive/quantizeSkinWeightRowU16.ts) extracts single-row largest-remainder `U16` quantization writing exact `Math.fround(q / 65535)` values; [quantizeSkinWeightsU16.ts](../../packages/human/src/internal/skin-rig/archive/quantizeSkinWeightsU16.ts) delegates to it.
2. [prepareHumanSkin.ts](../../packages/human/src/internal/skin-rig/prepareHumanSkin.ts) quantizes body skin weights right after `fillHumanMouthLining` (before correctives, lid targets, jaw/viseme targets and self-contact), wraps `redistributeJaw` to re-quantize the updated row and return the actual stored `U16` jaw weight, and quantizes `mouth.tongue` weights inside `skinnedMesh` before `prepareHumanTongueContacts`.
3. [IHumanJawTargetInput.ts](../../packages/human/src/internal/skin-rig/IHumanJawTargetInput.ts) adds optional `restPositions` (defaulting to `positions`, keeping unit tests in pure `Float64`). [prepareHumanSkin.ts](../../packages/human/src/internal/skin-rig/prepareHumanSkin.ts) passes `Float32Array.from(positions)`. [prepareHumanJawTargets.ts](../../packages/human/src/internal/skin-rig/prepareHumanJawTargets.ts) keeps `Float64` `positions` for target construction, uses `restPositions` for inverse-skinning and `pose.at`, and retains nonzero `viseme_PP` rim deltas when `restPositions !== positions` so binary32 rest rounding does not escape `SIGNIFICANT_SHIFT` pruning.
4. [compactHumanSkin.ts](../../packages/human/src/internal/skin-rig/compactHumanSkin.ts) accepts any `ArrayLike<number>` in `isQuantizedU16Weights` so pre-quantized rows convert to `Float32Array` without re-apportioning.

## Source comparisons

Local checkouts under `D:/github/contributions` informed the repair.

| Reference | Revision and symbol | Design consequence |
| --- | --- | --- |
| `libigl` | `fef4d6da6a19`, `include/igl/local_basis.cpp` and `include/igl/grad.cpp` | Replace single-edge tangent selection with 1-ring least-squares surface gradients so affine stretches and shear transport identically regardless of triangulation orientation. |
| `MetaHuman-DNA-Calibration` | `8297ff1bd6f1`, `dnacalib/DNACalib/src/dnacalib/commands/ScaleCommand.cpp` and `RotateCommand.cpp` | Preserve exact uniform scale and SE(3) rigid equivariance of blendshape deltas alongside anisotropic surface stretch. |
| `godot` | `7c97c297793c`, `core/math/vector3.cpp` (`Vector3::octahedron_decode`) | Continuous UV fold drops bottom bits on quantized borders; exact `32767`-scaled integer folding is needed for an `I16` lattice bijection. |
| `glTF` | `f6925ecaa292`, `extensions/2.0/Khronos/KHR_mesh_quantization/README.md` | Quantized integer attributes (`U16` weights, `F32` rest positions) must match the attributes consumed when authoring dependent pose-space targets. |
| `mpfb2` | `d9648f3257a0`, `src/mpfb/services/faceservice.py` | Retain the `1e-5 m` sparsity cutoff everywhere except `viseme_PP` rim compensation against binary32 rest rounding. |

## Archive version and pending batch verification

[PREPARED_SKIN_VERSION.ts](../../packages/human/src/internal/skin-rig/archive/PREPARED_SKIN_VERSION.ts) bumped from `52` to `53` for both the integer octahedral decode and pre-quantized target baking. Because tests and measurements are deferred to the unified batch verification round, the following items remain unverified:

- Re-pin `[53, "<sha256>"]` in [encodeHumanSkin.test.ts](../../packages/human/src/internal/skin-rig/archive/encodeHumanSkin.test.ts#L374) and the `normals` and `targets` digests in [prepareHumanSkin.test.ts](../../packages/human/src/internal/skin-rig/prepareHumanSkin.test.ts#L1089-L1098).
- Run the `@automovie/human` unit suites, including `prepareHumanTangentFrameTransfer.test.ts`, `skinOctahedralNormal.test.ts`, `decodeHumanSkin.test.ts`, `quantizeSkinWeightsU16.test.ts`, `prepareHumanJawTargets.test.ts`, `cutHumanMouth.test.ts`, `encodeHumanSkin.test.ts` and `prepareHumanSkin.test.ts`.
- Report cold setup and rigging separately. Verify the integrated branch against the `#5152` limits for warm preparation at most 2 s, 1-worker versus N-worker bit identity, archive at most 15 MiB, GPU morph VRAM at most 15 MiB, GPU versus CPU parity at most 0.000001 m, mesh updates within 16.6 ms of a parameter change (60 fps) and zero F1 visual regressions across `body-closeups`, `combined-matrix`, `expression-matrix`, `mouth-matrix` and `f1@viseme-matrix`.
