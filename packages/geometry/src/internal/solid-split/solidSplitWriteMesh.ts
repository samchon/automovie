import type { IAutoMovieMesh } from "@automovie/interface";

import type { ISolidSplitMeshWriter } from "./ISolidSplitMeshWriter";
import type { ISolidSplitVertex } from "./ISolidSplitVertex";

/** Allocate each retained render vertex once, preserving its attributes. */
export function solidSplitWriteMesh(
  source: IAutoMovieMesh,
): ISolidSplitMeshWriter {
  const positions: number[] = [];
  const normals: number[] | null = source.normals === null ? null : [];
  const uvs: number[] | null = source.uvs === null ? null : [];
  const colors: number[] | undefined =
    source.colors === undefined ? undefined : [];
  const reliefWeights: number[] | undefined =
    source.reliefWeights === undefined ? undefined : [];
  const indices: number[] = [];
  const mesh: IAutoMovieMesh = {
    positions,
    normals,
    uvs,
    ...(colors === undefined ? {} : { colors }),
    ...(reliefWeights === undefined ? {} : { reliefWeights }),
    indices,
    skin: null,
  };
  const records: Map<ISolidSplitVertex, number> = new Map();
  function index(vertex: ISolidSplitVertex): number {
    const preceding: number | undefined = records.get(vertex);
    if (preceding !== undefined) return preceding;
    const next: number = records.size;
    records.set(vertex, next);
    positions.push(vertex.point.x, vertex.point.y, vertex.point.z);
    normals?.push(vertex.normal!.x, vertex.normal!.y, vertex.normal!.z);
    uvs?.push(vertex.uv!.x, vertex.uv!.y);
    colors?.push(vertex.color!.x, vertex.color!.y, vertex.color!.z);
    reliefWeights?.push(vertex.relief!);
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
