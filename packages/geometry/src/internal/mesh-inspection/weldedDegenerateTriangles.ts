import type {
  IAutoMovieMesh,
  IAutoMovieWeldMeshVertices,
} from "@automovie/interface";

import { collapsedTriangleOrdinals } from "../mesh-topology/collapsedTriangleOrdinals";
import { weldMeshVertices } from "../mesh-topology/physicalMeshPartition/weldMeshVertices";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";

export function weldedDegenerateTriangles(mesh: IAutoMovieMesh): number[] {
  const indices: ArrayLike<number> = triangleIndicesOf(mesh, "mesh topology");
  const { vertices }: IAutoMovieWeldMeshVertices.IResult =
    weldMeshVertices(mesh.positions, true);
  return collapsedTriangleOrdinals(indices, vertices);
}
