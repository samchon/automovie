# Human skin preparation, archive and CLI cache (#5147, #5148, #5150, #5151)

## Cache identity

The [capture subject](../../packages/human/src/executable/subjects.ts) serializes the [F1 master preset](human-5146-construction-lod.md) before realization. Commit `4c17cfa08c` introduced archive version 51 and wired the preset into both the browser fallback and the [CLI preparation entry](../../packages/human/src/executable/prepareHumanSkinArchive.ts). Compare the construction options, body chord and grid overrides, eye grid, piece chord and mouth settings on both paths.

Commit `4b392d8087` expanded the [specimen digest](../../packages/human/src/executable/f1SpecimenDigest.ts) to include native body data, feature tables, placement, root controls and limb presets. The [spec digest](../../packages/human/src/internal/skin-rig/archive/digestHumanSkinSpec.ts) also includes the version, skeleton, construction and preparation options, and shares lazy once-per-process static table hashing in [digestHumanSkinTables.ts](../../packages/human/src/internal/skin-rig/archive/digestHumanSkinTables.ts) with [digestHumanSkin.ts](../../packages/human/src/internal/skin-rig/archive/digestHumanSkin.ts) so warm lookups do not re-hash immutable base64 data tables. Check a cache miss when these inputs change and a hit when equivalent default flags are omitted.

Capture matrices share the full archive by default. Material coordinates cost three 64-bit values per chart vertex, about 1.37 MiB for 60,000 such vertices. A draw-only caller can set `includeCoordinates: false` to store an empty coordinate tensor under a separate key. Restored `coordinate()` and `locate()` calls then throw. Splitting the capture matrices between these keys would incur a second cold preparation.

## Encoding and restoration

The [encoder](../../packages/human/src/internal/skin-rig/archive/encodeHumanSkin.ts) stores an eight-byte header length, padded JSON metadata, aligned tensors and a 32-byte SHA-256 digest over the preceding bytes. The [decoder](../../packages/human/src/internal/skin-rig/archive/decodeHumanSkin.ts) must validate the expected identity and allocation bounds before exposing restored data.

| Field | Encoding and checks |
| --- | --- |
| Positions and position deltas | Use 32-bit floats. Compare deformation against the 64-bit reference. |
| Weights | Distribute the largest remainders to obtain an unsigned 16-bit sum of 65,535. Check normalized sums within the existing 0.000001 admission limit and stability after another encoding pass. |
| Indices | Bone indices fit one byte through 255. Triangle and morph indices fit two bytes through 65,535. Account for wider storage when a maximum exceeds the limit. |
| Normals | Unit normals use two signed 16-bit octahedral coordinates. Canonicalize equivalent outer edges and the south pole before comparing round trips. Morph normal deltas in the range −2 to 2 use signed 16-bit components. |
| Colors | Compare three bytes per vertex with eight bytes per nonwhite vertex. For sparse RGB, bound the record count by the vertex count and the expanded float bytes by both archive size and decoder budget. Exercise tight budgets and malformed counts. |

Cold compaction attaches typed mesh buffers before tongue contact synthesis. The preparation pipeline runs [compactHumanSkin.ts](../../packages/human/src/internal/skin-rig/compactHumanSkin.ts) first, builds `prepareMeshContact` once over a live unboxed view ([viewPreparedMesh.ts](../../packages/human/src/internal/skin-rig/archive/viewPreparedMesh.ts)) of the compacted tongue mesh, bakes consonant contacts in [prepareHumanTongueContacts.ts](../../packages/human/src/internal/skin-rig/prepareHumanTongueContacts.ts) with unboxed oral readers ([pickHumanMouthLining.ts](../../packages/human/src/internal/skin-rig/pickHumanMouthLining.ts), [humanSpeechLining.ts](../../packages/human/src/internal/skin-rig/humanSpeechLining.ts), [fitHumanTongueContact.ts](../../packages/human/src/internal/skin-rig/fitHumanTongueContact.ts)), compacts the newly baked consonant targets via [compactHumanSkinTargets.ts](../../packages/human/src/internal/skin-rig/compactHumanSkinTargets.ts), and hands that single `IMeshContact` operator into [restoreHumanSkin.ts](../../packages/human/src/internal/skin-rig/restoreHumanSkin.ts). Because `viewPreparedMesh` reads `PREPARED_MESH_BUFFERS` for base attributes while delegating `targets` live, the single strain operator avoids both a Float64-versus-Float32 rest residual and a second `prepareSkinStrain` build, and sees the reassigned compacted consonant targets on later poses. A throwaway one-shot strain operator was rejected because it builds `prepareSkinStrain` twice on cold cut-mouth skins and bakes consonant targets against Float64 rest geometry instead of the stored Float32 positions and `oct16` normals. The encoder traverses mesh keys in order and substitutes typed fields before accessing lazy array getters. [restoreHumanSkin.ts](../../packages/human/src/internal/skin-rig/restoreHumanSkin.ts) and [createHumanSkinInstance.ts](../../packages/human/src/internal/skin-rig/createHumanSkinInstance.ts) also wrap core skinning and contact inputs with `viewPreparedMesh` so CPU instance reads avoid materializing public arrays. Verify JSON and typia compatibility separately.

At 60,000 body vertices, eight influences per vertex and roughly six triangle indices per vertex, the following estimates cover selected fields only. They exclude eyes, mouth, headers, padding, colors, region labels, morph targets and other variable data. Count the actual body vertices separately from the total skinned vertices.

| Field | Bytes per body vertex | Estimated MiB |
| --- | ---: | ---: |
| Weights and bone indices at one byte per index | 24 | 1.37 |
| Positions and unit normals | 16 | 0.92 |
| Triangle indices at two bytes per index | 12 | 0.69 |
| Optional material coordinates | 24 | 1.37 |

The earlier planning model estimated about 2.3 MiB for morph targets at this density. The number of affected vertices varies by target. Measure the entire encoded archive against 15 MiB and the GPU morph allocation independently.

## Preparation and worker failures

- A moved vertex outside the scoped normal fan's reach triggers a full rebuild even if it appears in the adjacent ring. Check boundary vertices against full normals. Face binding tracks each touched source independently of its accumulated weight because signed moving least squares contributions can cancel.
- The [worker host](../../packages/cli/src/internal/page/createHumanSkinContactWorkerPool.ts) introduced in `4709b6fce6` partitions contact work into indexed ranges. Check bit identity across synchronous, one-worker and multiple-worker preparation. Compare progress events in joint order, with one bind followed by one bake per joint.
- In `4b392d8087`, the [worker](../../packages/cli/src/internal/page/runHumanSkinContactWorker.ts) reports uncaught failures and unexpected exits in shared control slot 3 using a one-based worker identifier. It sets the failure flag, clears the pending count and notifies waiters. Check that the pool rejects further work. The per-batch timeout is capped at ten minutes within the thirty-minute child budget.
- Resolve relative entries against the requested project root before bundling. A forced cache replacement must bypass a pending ordinary lookup that could return corrupt bytes. Check concurrent callers and recovery through the real CLI store.
- The contact matrix enables GPU readback by default. Reserve `readback: false` for CPU-only callers. Keep readback enabled for GPU parity measurements.

## Source comparisons

Local paths are relative to `D:/github/contributions`. Each mechanism below informed a design choice in AutoMovie.

| Reference | Application |
| --- | --- |
| Anny `8f35dc2df1c4`, `anny/src/anny/models/model_data.py` | Key the cache from the builder and its inputs before expensive realization. |
| glTF `f6925ecaa292`, `glTF/extensions/2.0/Khronos/KHR_mesh_quantization/README.md` | Choose component widths by attribute and normalize integer weights and colors. |
| Cigolle et al., JCGT 3(2), 2014, listings 1 and 2 | Encode unit normals on an octahedron and inspect the fold boundaries. |
| [Safetensors format](https://github.com/huggingface/safetensors#format) | Separate tensor metadata and contiguous payloads. AutoMovie adds its own alignment and digest. |
| Three.js `7817146e973c`, `three.js/src/core/BufferAttribute.js` | Carry typed attributes through to upload while retaining the public mesh representation. |
| ozz-animation `744eb9d99f60`, `ozz-animation/src/animation/runtime/sampling_job.cc` and `ozz-animation/src/geometry/runtime/skinning_job.cc` | Choose the compact buffer representation before preparing operators so cached state never diverges from runtime storage. |
| Godot `7c97c297793c`, `godot/core/math/vector3.cpp` (`Vector3::octahedron_decode`) | Fold quantized `I16` octahedral normals in exact integer units before normalization to preserve border bijections. |
| libigl `fef4d6da6a19`, `libigl/include/igl/parallel_for.h` and `default_num_threads.h` | Partition ranges and assemble results in fixed index order, and match rest vertex precision inside cotangent operators. |
| PCL `3346843ea6b9`, `pcl/surface/include/pcl/surface/impl/mls.hpp` and Bullet `d3afe76132fc`, `bullet3/src/LinearMath/btMatrix3x3.h` | Fit local face geometry with moving least squares and a small symmetric eigensolver. |
| MPFB2 `d9648f3257a0`, `mpfb2/src/mpfb/services/faceservice.py` and MetaHuman DNA `8297ff1bd6f1`, `MetaHuman-DNA-Calibration/dnacalib/DNACalib/src/dna/LODMapping.cpp` | Compare sparse target selection and regional ownership. Check the 0.00001 m shift cutoff and two-ring normal support together. |

## Pending verification

Version 51 could prepare negative zero in both octahedral coordinates and morph normal deltas. Signed integer storage decoded these as positive zero. Version 52 canonicalized zero during preparation so exact comparisons survived storage. Version 53 (`f796e7be90`) switched octahedral decoding to exact integer folding and pre-quantized skin weights and `restPositions` before target baking; CI run `49408271926` (job `152076252136`) verified the updated tube `normals` and `targets` digests in [prepareHumanSkin.test.ts](../../packages/human/src/internal/skin-rig/prepareHumanSkin.test.ts) and the version 53 archive digest in [encodeHumanSkin.test.ts](../../packages/human/src/internal/skin-rig/archive/encodeHumanSkin.test.ts).

Version 54 compacts meshes before tongue consonant contact baking (Alternative B2) and fixes the unreachable `deficit < 0` remainder tie-break in [quantizeSkinWeightRowU16.ts](../../packages/human/src/internal/skin-rig/archive/quantizeSkinWeightRowU16.ts) (`<=` preserves non-increasing order). Tube body digests in `prepareHumanSkin.test.ts` do not include `mouth.sac` and stay on the run `49408271926` values, while the version 54 archive digest in `encodeHumanSkin.test.ts` remains at the verified version 53 pin until batch verification computes and confirms the version 54 SHA-256 across Windows and Linux. New unit regressions covering cut-mouth cold-versus-decoded tongue parity ([cutHumanMouth.test.ts](../../packages/human/src/internal/head/mouth-construction/cutHumanMouth.test.ts)), unboxed CPU skin and lining evaluation ([decodeHumanSkin.test.ts](../../packages/human/src/internal/skin-rig/archive/decodeHumanSkin.test.ts)), and single-preparation live-targets tongue strain reuse ([createHumanSkinInstance.test.ts](../../packages/human/src/internal/skin-rig/createHumanSkinInstance.test.ts)) are written and unexecuted pending the unified batch verification round. Run the archive, contact, cache and CLI regressions together with the [campaign checks](performance-5159.md#skin-preparation-and-rendering).

Record peak heap use, deformation drift against the 0.000005 m limit, `fitHumanTongueContact` admissibility under Float32 lining and tongue rest geometry, and the four standalone visual comparisons. Separate construction and mouth timings before considering loft reuse in `AutoMovieHumanF1.ts` or mirrored dental arches in `prepareHumanMouthParts.ts`. Both changes need seam and bit parity checks.
