import type { IAutoMovieMesh } from "@automovie/interface";

import type { ISolidSplitMeshWriter } from "./ISolidSplitMeshWriter";
import type { ISolidSplitVertex } from "./ISolidSplitVertex";

/** Allocate each retained render vertex once, preserving its attributes. */
export function solidSplitWriteMesh(
  source: IAutoMovieMesh,
): ISolidSplitMeshWriter {
  const indices: number[] = [];
  const mesh: IAutoMovieMesh = {
    positions: [],
    normals: source.normals === null ? null : [],
    uvs: source.uvs === null ? null : [],
    ...(source.colors === undefined ? {} : { colors: [] }),
    ...(source.reliefWeights === undefined ? {} : { reliefWeights: [] }),
    indices,
    skin: null,
  };
  const records: Map<ISolidSplitVertex, number> = new Map();
  function index(vertex: ISolidSplitVertex): number {
    const preceding: number | undefined = records.get(vertex);
    if (preceding !== undefined) return preceding;
    const next: number = records.size;
    records.set(vertex, next);
    mesh.positions.push(vertex.point.x, vertex.point.y, vertex.point.z);
    if (mesh.normals !== null)
      mesh.normals.push(vertex.normal!.x, vertex.normal!.y, vertex.normal!.z);
    if (mesh.uvs !== null) mesh.uvs.push(vertex.uv!.x, vertex.uv!.y);
    if (mesh.colors !== undefined)
      mesh.colors.push(vertex.color!.x, vertex.color!.y, vertex.color!.z);
    if (mesh.reliefWeights !== undefined)
      mesh.reliefWeights.push(vertex.relief!);
    return next;
  }
  return {
    mesh,
    triangle(
      a: ISolidSplitVertex,
      b: ISolidSplitVertex,
      c: ISolidSplitVertex,
    ): void {
      indices.push(index(a), index(b), index(c));
    },
  };
}
