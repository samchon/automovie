# Solid mesh assembly

## Incidence during a face append

[Face assembly](../../packages/core/src/internal/solid-mesh/solidMeshFace.ts) checks directed edges against the current face and the earlier triangles. [Ledger synchronization](../../packages/core/src/internal/solid-mesh/solidMeshIncidence.ts) finds the greatest index while comparing the unchanged prefix and copying the replacement suffix. A triangle can only repeat an earlier edge if both endpoints are at most that index. A truncated or replaced buffer therefore lowers the bound without a second scan. The extra maximum comparison on unchanged prefixes may cost more than the saved lookups on small appends.

Always check duplicates within the incoming face. Its local integer key uses a fixed vertex count for that face and falls back to a delimited pair outside the safe integer range. The public ledger keeps string keys across appends so bridges, boundary triangulation and diagonal replacement can probe the same occupied edges.

## Sampling and fairing

[Grid preparation](../../packages/core/src/internal/solid-chart-mesh/gridSolidMesh.ts) reads one jet at each station and phase. Even without trim loops the tangent cross product must be regular and both tangent lengths contribute to the chart metric. Copy the position before a surface can reuse its buffers. Retain derivatives for trim classification. Domain barriers and the periodic spacing check apply on both paths.

[Fairing](../../packages/core/src/internal/solid-chart-mesh/fairSolidMesh.ts) uses the count and prefix sum layout described by [libigl unique_edge_map at fef4d6da6a19](https://github.com/libigl/libigl/blob/fef4d6da6a192c91eed6b269c3e9c420c495907a/include/igl/unique_edge_map.cpp#L81-L101). The deduplicated neighbour lists already supply the row counts. Allocate the signed 32-bit column buffer once and retain first-visit order to preserve the floating-point sum. The first fixed ring contributes rows and the second supplies boundary values. An offset beyond the signed range refuses the operation before positions change.

## Verification

The [unit run on f796e7be90](https://github.com/samchon/automovie/actions/runs/49408271926/job/152076252136) predates these changes. Check ledger truncation and replacement, reusable jets, singular charts, fixed rings, missing rims and construction digests in the combined round. Runtime and allocation savings remain unmeasured.
