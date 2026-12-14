# Sparse morph texture costs and skin readback

Use the layout in `5bc8296db7` to reconcile the memory inventory with GPU allocations. The [render integration changes](sparse-morphs.md) in `21a44f6dbd` cover wear expansion, live edits and shared materials.

## Texture allocation per region

A triangle can move under one target while remaining fixed under every other target. Removing static triangles still leaves space for all those zero deltas in a rectangular array of target layers. Compressed sparse rows store each vertex's nonzero deltas in ascending target order. The row offsets cost memory even for vertices with no entries.

Let `V` count vertices on the drawn piece, `P` count nonzero position entries and `N` count nonzero normal entries. For each table of `n` texels, [computeSparseMorphTextureSize](../../packages/render/src/internal/scene-assembly/computeSparseMorphTextureSize.ts) uses `c = max(1, n)`, `w = min(16384, ceil(sqrt(c)))` and `A(n) = w × ceil(c / w)`. Count the padded area of each table separately.

| Texture | Format | Allocated bytes |
| --- | --- | ---: |
| Position offsets | R32UI | 4 × A(V + 1) |
| Position entries | RGBA32F | 16 × A(P) |
| Normal offsets, only if N > 0 | R32UI | 4 × A(V + 1) |
| Normal entries, only if N > 0 | RGBA16F | 8 × A(N) |

The fourth channel holds the target index. All 256 possible indices fit exactly in binary16. The normal components still undergo rounding. The position error threshold alone cannot detect a shading regression. Inspect the captured normals and lit surface separately.

[Three.js DataUtils](https://github.com/mrdoob/three.js/blob/7817146e9/src/extras/DataUtils.js) supplies the half-float conversion. [WebGLUniforms](https://github.com/mrdoob/three.js/blob/7817146e9/src/renderers/webgl/WebGLUniforms.js) accepts a flat array for the 64 four-component influence vectors. Include all region textures in the byte comparison. Measure the serialized archive separately.

## Detecting stale readback

[prepareSkinReadback](../../packages/render/src/internal/skeletal-pose/prepareSkinReadback.ts) reuses an RGBA buffer across pieces. A failed read could otherwise return finite coordinates from the preceding piece. Each draw writes an integer from 1 through 16,777,215 into alpha. The reader checks each vertex against the current value before accepting its coordinates. It clears the buffer before reusing 1 on wraparound.

A single row reads only the piece's vertex count. Multiple rows read the full target width through the last occupied row. Validate the scalar tail as well as the groups of four vertices, especially when a smaller piece follows a larger one.

## Verification still required

Run the layout, inventory and readback suites together with the [WebGL2 integration case](../../test/src/integration/capture/test_integration_skin_readback.ts). Compare the inventory with the prepared model and the live group for identical geometry. The synthetic 60,000-vertex case cannot establish the [F1 memory, parity and visual targets](performance-5159.md#skin-preparation-and-rendering) on the actual master.
