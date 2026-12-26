# `@automovie/geometry`

Geometry builds shapes and answers spatial questions at a given pose. It supplies the [compiler](../compiler/README.md) with curves, lofts, solids, garment cuts, skinning, joint ranges, mass properties and layout operations.

## Inspect a mesh

A mesh can display a surface without enclosing a volume. Before using its volume to calculate mass, inspect its edges and winding.

```ts
import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

export function inspect(mesh: IAutoMovieMesh) {
  return AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology(mesh);
}
```

The [topology record](../interface/src/geometry/mesh/IAutoMovieMeshTopology.ts) counts collapsed triangles, boundary edges and edges shared by more than two triangles. `watertight` checks edge incidence. Interpreting signed volume also requires consistent winding.

## Choose a spatial query

`AutoMovieGeometrySeparationOperations` measures separation between placed shapes. To check whether the gap holds between two poses, use [physics](../physics/README.md) with bounds on their motion. For placements and routes in a declared environment, use `compiler.environment`.

The [public exports](src/index.ts) also include deterministic binary64 arithmetic, exact predicates, linear algebra and quadratic programming. This package depends only on [interface](../interface/README.md) within AutoMovie.
