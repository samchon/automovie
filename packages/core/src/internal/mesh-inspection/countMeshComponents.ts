import {
  AutoMovieGeometryDisjointSetOperations,
  AutoMovieGeometryMeshTopologyOperations,
} from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

const createDisjointSet = AutoMovieGeometryDisjointSetOperations.createDisjointSet;
const findDisjointSet = AutoMovieGeometryDisjointSetOperations.findDisjointSet;
const joinDisjointSet = AutoMovieGeometryDisjointSetOperations.joinDisjointSet;
const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

export function countMeshComponents(mesh: IAutoMovieMesh): number {
  const indices: number[] = triangleIndicesOf(mesh, "mesh components");
  const parent: number[] = createDisjointSet(mesh.positions.length / 3);
  for (let t: number = 0; t + 2 < indices.length; t += 3)
    for (let e: number = 0; e < 3; ++e)
      joinDisjointSet(parent, indices[t + e]!, indices[t + ((e + 1) % 3)]!);
  const components: Set<number> = new Set();
  for (let t: number = 0; t < indices.length; t += 3)
    components.add(findDisjointSet(parent, indices[t]!));
  return components.size;
}
