# Zero-boxing archive decode and static mesh upload (#5148)

This document records the upstream references, design, tradeoffs, and verification gaps for removing boxed `number[]` allocations from `decodeHumanSkin`, the private prepared mesh buffer protocol, `splitMeshMorphRegions`, and `buildGeometry` static attribute uploads after `4c17cfa08c` and `5bc8296db7`.

## Upstream references

| Source | Revision | Path | Verified mechanism |
| --- | --- | --- | --- |
| three.js (`D:/github/contributions/three.js`) | `7817146e973c` | `src/core/BufferAttribute.js` (lines 21, 827, 873, 934) | `BufferAttribute(array, itemSize, normalized)` stores a typed array by reference, whereas `Float32BufferAttribute`, `Uint16BufferAttribute`, and `Uint32BufferAttribute` always construct a new typed array copy even when given a matching typed array. |
| three.js (`D:/github/contributions/three.js`) | `7817146e973c` | `src/core/BufferGeometry.js` (line 233) | `setIndex(index)` accepts a `BufferAttribute` by reference with zero copy and zero scan, whereas passing a plain JS array scans all indices via `arrayNeedsUint32` and allocates a new typed buffer attribute. |
| three.js (`D:/github/contributions/three.js`) | `7817146e973c` | `examples/jsm/loaders/GLTFLoader.js` (lines 3185, 3271) | `loadAccessor` builds an aligned typed-array view over the binary buffer and wraps it directly in `new BufferAttribute(array, itemSize, normalized)` for both vertex attributes and element indices. |
| glTF 2.0 (`D:/github/contributions/glTF`) | `f6925ecaa292` | `specification/2.0/Specification.adoc` (lines 1081-1148, 1320-1370) | Buffer views align accessor offsets and strides to component element sizes so readers construct typed views directly over the binary payload without unpacking through boxed scalar lists. |
| glTF 2.0 `KHR_mesh_quantization` (`D:/github/contributions/glTF`) | `f6925ecaa292` | `extensions/2.0/Khronos/KHR_mesh_quantization/README.md` (lines 34-70) | Quantized mesh primitives store compact integer normals and colours on disk while exposing standard vertex attributes at draw time. |
| Godot (`D:/github/contributions/godot`) | `7c97c297793c` | `modules/gltf/structures/gltf_accessor.cpp` (lines 594, 784-792) | Decodes binary accessor payloads straight into contiguous typed buffers (`PackedFloat32Array`, `PackedInt32Array`) rather than boxed dynamic arrays. |

## Remaining boxing after `4c17cfa08c` and `5bc8296db7`

Commit `4c17cfa08c` compacted the safetensors archive to version 51 (`u16-norm` weights, `U8`/`U16` bone indices, `U16`/`U32` indices, `oct16` base normals, `snorm16-2` morph normal deltas, `sparse-u8-rgb` and `u8-norm` colours) while keeping `IAutoMovieMesh` base attribute contracts as `number[]` to preserve public JSON and typia shapes and avoid colliding with parallel render work. Four boxing sites remained on the warm decode-to-GPU path:

1. `decodeHumanSkin.ts` unpacked `oct16` normals (allocating a 3-tuple per vertex plus `new Array<number>`), `u8-norm` colours, and `sparse-u8-rgb` colours into boxed `number[]`, widened `U16` mesh indices into `Uint32Array`, and then called `boxMeshAttributes(mesh)` to copy every decoded `Float32Array` and `Uint32Array` base attribute (`positions`, `normals`, `uvs`, `colors`, `reliefWeights`, `indices`) into `new Array<number>`.
2. `restoreHumanSkin.ts` read `bodyMesh.indices` synchronously during decode, which would force lazy materialization of `bodyMesh.indices` unless it reads the private prepared index buffer first.
3. `splitMeshMorphRegions.ts` read `mesh.positions`, `mesh.normals`, `mesh.uvs`, `mesh.colors`, `mesh.reliefWeights`, and `mesh.indices` directly and called `gather()` to allocate boxed `number[]` for every split piece's base attributes, skin weights, bone indices, and sparse morph targets, plus boxed `number[]` for `kept` and `pieceIndices`.
4. `buildGeometry.ts` uploaded every base attribute through `new THREE.Float32BufferAttribute(...)` and `geo.setIndex(number[])`, forcing a second full copy and index range scan, and wrapped the freshly allocated 8-slot `idx0`/`idx1`/`w0`/`w1` typed arrays in `Uint16BufferAttribute` and `Float32BufferAttribute`, copying all four arrays a second time.

## Design

### Private prepared mesh buffer protocol

Both `@automovie/human` and `@automovie/render` share a private non-enumerable symbol `Symbol.for("automovie.preparedMeshBuffers")` (`PREPARED_MESH_BUFFERS`) carrying an `IPreparedMeshBuffers` record (`positions`, `normals`, `uvs`, `colors`, `reliefWeights` as `Float32Array`, and `indices` as `Uint16Array | Uint32Array`).

- Public contracts in `@automovie/interface` and typia schemas stay untouched: `IAutoMovieMesh` keeps its `number[]` fields and requires no widening across unrelated packages.
- `attachPreparedMeshBuffers(mesh, buffers)` defines `[PREPARED_MESH_BUFFERS]` with `enumerable: false` (following `packages/core/AGENTS.md`) so `JSON.stringify`, `Object.keys`, `for..in`, object spread, typia validators, and `assert.deepEqual` ignore the symbol.
- For each field present in `buffers`, `attachPreparedMeshBuffers` installs an enumerable configurable getter/setter on `mesh`. Reading a public field lazily boxes the typed array into a genuine `number[]`, deletes that entry from `buffers`, and replaces the accessor with a plain writable data property. Assigning to the field likewise deletes the entry from `buffers` and replaces it with a plain data property.
- Because materialization or reassignment immediately detaches the typed entry from `buffers`, any subsequent in-place mutation of the public `number[]` (such as `mesh.positions[0] = ...`) can never become out of sync with a stale typed buffer.

### Zero-boxing archive decode (`packages/human`)

- `decodeHumanSkin.ts` retains the single aligned `ArrayBuffer` copy (`store`) so decoded skins own their storage even when the caller passes an unaligned view or zeroes the input buffer afterwards.
- `oct16` normals decode through `decodeOctahedralNormals.ts` directly into `Float32Array` without per-vertex tuple allocations or `new Array<number>`, preserving exact binary32 parity with `skinOctahedralNormalDecode`.
- `u8-norm` and `sparse-u8-rgb` colours unpack directly into `Float32Array` (`byte / 255` stored in binary32 equals `Math.fround(byte / 255)` bit-for-bit).
- `U16` `indices` stay zero-copy `Uint16Array` views in the JSON reviver. In the mesh post-pass, mesh `indices` remain zero-copy `Uint16Array` inside `IPreparedMeshBuffers`, while sparse morph target `indices` widen to `Uint32Array` to satisfy `IAutoMovieMeshMorphTarget` and match `compactHumanSkin.ts`.
- `boxMeshAttributes` is removed and replaced by `prepareDecodedMesh`, which moves all decoded typed base attributes (`positions`, `normals`, `uvs`, `colors`, `reliefWeights`, `indices`) into `IPreparedMeshBuffers` and installs lazy getters via `attachPreparedMeshBuffers`.
- `restoreHumanSkin.ts` reads `readPreparedMeshBuffers(bodyMesh)?.indices ?? bodyMesh.indices` so decode plus restore never materializes `bodyMesh.indices`.
- The typed upload change kept the version 51 layout. [Version 52](human-archive.md#pending-verification) canonicalizes signed zero before storage.

### Zero-copy static upload and typed region split (`packages/render`)

- `buildGeometry.ts` checks `readPreparedMeshBuffers(mesh)` before accessing public getters on `mesh`, wraps typed `Float32Array` base attributes (`position`, `normal`, `uv`, `color`, `reliefWeight`) and `Uint16Array`/`Uint32Array` `index` directly in `new THREE.BufferAttribute(typed, itemSize)`, and wraps 8-slot `idx0`/`idx1`/`w0`/`w1` directly in `new THREE.BufferAttribute(...)` instead of copying through `Uint16BufferAttribute`/`Float32BufferAttribute`.
- `splitMeshMorphRegions.ts` checks `readPreparedMeshBuffers(mesh)` without invoking lazy getters, reuses one `Int32Array` `kept` workspace across pieces, emits `Uint16Array` (when piece vertex count is at most 65,536) or `Uint32Array` piece indices when input indices are typed, gathers typed base attributes into `Float32Array` attached via `attachPreparedMeshBuffers`, and preserves typed `skin.boneIndices` (`Uint16Array`), `skin.weights` (`Float32Array`), and sparse/dense `target` buffers (`Float32Array`, `Uint32Array`) while keeping plain `number[]` inputs on exact Float64 arrays.
- `applyShape` (`prepareApplyShape.ts`, `writeRestShapeGeometry.ts`, `prepareSceneModel.ts`) is untouched; template geometries remain immutable because `createContactGeometry` clones `position` and `normal` before any contact or `applyShape` mutation.

## Tradeoffs

1. Private symbol plus lazy getters vs widening `IAutoMovieMesh` in `@automovie/interface`: keeping `IAutoMovieMesh` unchanged avoids breaking JSON/typia contracts and avoids wide edits across `core`, `archetypes`, `ingest`, and `#5154` consumers, at the cost of a small internal symbol reader in `human` and `render`.
2. Unpacking `u8-norm` and `sparse-u8-rgb` colours into `Float32Array` vs normalized `Uint8Array`: `Float32Array` preserves exact `Float32Array` attribute type and `[0, 1]` scalar values expected by existing render tests and attribute readers while eliminating boxed `number[]` heap overhead.
3. Retaining one aligned `ArrayBuffer` copy in `decodeHumanSkin` vs viewing the caller's `Uint8Array.buffer` directly: copying once keeps decoded skins isolated from caller buffer reuse or unaligned `byteOffset` inputs as required by `AutoMovieHumanPreparedSkin.decode`.

## Verification gaps

1. No unit tests, benchmarks, captures, or measurements ran during this implementation pass; local checking used `type.watch.log` only.
2. Owner regressions written without execution (`packages/human/src/internal/skin-rig/archive/decodeHumanSkin.test.ts`, plus new cases in `packages/render/src/internal/scene-assembly/buildGeometry.test.ts` and `splitMeshMorphRegions.test.ts`) must run in the batch-experiment phase alongside `encodeHumanSkin.test.ts`.
3. The version 52 archive passed the local digest and byte-for-byte round trip in `encodeHumanSkin.test.ts`. Warm decode time (`<= 1.0 s` on 2.21M mesh / `<= 100 ms` on LOD), peak V8 heap reduction (`>= 3x`) and GPU-vs-CPU parity (`<= 1e-6 m`) remain unverified.
4. Non-owned callers outside this task's scope (`packages/render/src/internal/skeletal-pose/prepareRenderContact.ts`, `packages/render/src/internal/scene-assembly/prepareSceneModel.ts` `shapeSource`, and `packages/human/src/executable/subjects.ts` `pieceReport`) still read `mesh.positions`, `mesh.normals`, or `mesh.indices` directly; lazy getters keep them functionally identical until their owners switch those reads to `readPreparedMeshBuffers` if batch profiling shows materialization cost there.
