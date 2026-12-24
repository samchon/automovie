import type {
  IAutoMovieMesh,
  IAutoMovieWeldMeshVertices,
} from "@automovie/interface";

import { weldMeshVertices } from "../mesh-topology/physicalMeshPartition/weldMeshVertices";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";

export function weldedDegenerateTriangles(mesh: IAutoMovieMesh): number[] {
  const indices: ArrayLike<number> = triangleIndicesOf(mesh, "mesh topology");
  const { vertices }: IAutoMovieWeldMeshVertices.IResult =
    weldMeshVertices(mesh.positions);
  const degenerate: number[] = [];
  for (let at: number = 0; at < indices.length; at += 3) {
    const a: number = vertices[indices[at]!]!;
    const b: number = vertices[indices[at + 1]!]!;
    const c: number = vertices[indices[at + 2]!]!;
    if (a === b || b === c || c === a) degenerate.push(at / 3);
  }
  return degenerate;
}
