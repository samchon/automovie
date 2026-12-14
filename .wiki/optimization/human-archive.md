# Human skin preparation, archive and CLI cache (#5147, #5148, #5150, #5151)

## Cache identity

The [capture subject](../../packages/human/src/executable/subjects.ts) serializes the [F1 master preset](human-5146-construction-lod.md) before realization. Commit `4c17cfa08c` introduced archive version 51 and wired the preset into both the browser fallback and the [CLI preparation entry](../../packages/human/src/executable/prepareHumanSkinArchive.ts). Compare the construction options, body chord and grid overrides, eye grid, piece chord and mouth settings on both paths.

Commit `4b392d8087` expanded the [specimen digest](../../packages/human/src/executable/f1SpecimenDigest.ts) to include native body data, feature tables, placement, root controls and limb presets. The [spec digest](../../packages/human/src/internal/skin-rig/archive/digestHumanSkinSpec.ts) also includes the version, skeleton, construction and preparation options. Check a cache miss when these inputs change and a hit when equivalent default flags are omitted.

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

Cold compaction attaches typed mesh buffers after tongue contact synthesis. The encoder traverses mesh keys in order and substitutes typed fields before accessing lazy array getters. Check that re-encoding, piece reports, skin instances, self-contact preparation, core geometry and renderer upload avoid materializing public arrays. Verify JSON and typia compatibility separately.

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
| libigl `fef4d6da6a19`, `libigl/include/igl/parallel_for.h` and `default_num_threads.h` | Partition ranges and assemble results in fixed index order. |
| PCL `3346843ea6b9`, `pcl/surface/include/pcl/surface/impl/mls.hpp` and Bullet `d3afe76132fc`, `bullet3/src/LinearMath/btMatrix3x3.h` | Fit local face geometry with moving least squares and a small symmetric eigensolver. |
| MPFB2 `d9648f3257a0`, `mpfb2/src/mpfb/services/faceservice.py` and MetaHuman DNA `8297ff1bd6f1`, `MetaHuman-DNA-Calibration/dnacalib/DNACalib/src/dna/LODMapping.cpp` | Compare sparse target selection and regional ownership. Check the 0.00001 m shift cutoff and two-ring normal support together. |

## Pending verification

Version 51 could prepare negative zero in both octahedral coordinates and morph normal deltas. Signed integer storage decoded these as positive zero. Version 52 canonicalizes zero during preparation so exact comparisons survive storage. The dense tube pins now cover decoded octahedral normals and normalized U16 weights. Its bone indices, physical aliases and position targets kept their digests. Run the archive, contact, cache and CLI regressions together with the [campaign checks](performance-5159.md#skin-preparation-and-rendering).

Record peak heap use, deformation drift against the 0.000005 m limit and the four standalone visual comparisons. Separate construction and mouth timings before considering loft reuse in `AutoMovieHumanF1.ts` or mirrored dental arches in `prepareHumanMouthParts.ts`. Both changes need seam and bit parity checks.
