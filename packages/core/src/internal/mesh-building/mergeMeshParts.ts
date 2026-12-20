import { AutoMovieGeometryMeshTopologyOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshAssembly,
  IAutoMovieMeshGroup,
  IAutoMovieMeshPart,
} from "@automovie/interface";

import { mergeMeshes } from "./mergeMeshes";
import { transformMesh } from "./transformMesh";

const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;

export function mergeMeshParts(
  parts: readonly IAutoMovieMeshPart[],
): IAutoMovieMeshAssembly {
  const seen: Set<string> = new Set();
  for (const part of parts) {
    if (seen.has(part.id))
      throw new Error(`mesh part id "${part.id}" must be unique`);
    seen.add(part.id);
  }
  const placed: IAutoMovieMesh[] = parts.map(
    (part: IAutoMovieMeshPart): IAutoMovieMesh => {
      triangleIndicesOf(part.mesh, `mesh part "${part.id}"`);
      return part.transform === undefined
        ? part.mesh
        : transformMesh(part.mesh, part.transform);
    },
  );
  const groups: IAutoMovieMeshGroup[] = [];
  let start: number = 0;
  placed.forEach((mesh: IAutoMovieMesh, index: number): void => {
    const count: number = mesh.indices?.length ?? mesh.positions.length / 3;
    groups.push({ id: parts[index]!.id, start, count });
    start += count;
  });
  return { mesh: mergeMeshes(placed), groups };
}
