import type {
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { viewPreparedMesh } from "./archive/viewPreparedMesh";

export function registeredSkinMesh(
  part: string,
  mesh: IAutoMovieMesh,
  rawToRetained: Int32Array | null,
): IAutoMovieModelProducts.IBindMesh {
  const count: number = viewPreparedMesh(mesh).positions.length / 3;
  const rows: number[] = new Array<number>(count);
  if (rawToRetained === null) {
    for (let v: number = 0; v < count; ++v) rows[v] = v;
  } else {
    for (let raw: number = 0; raw < rawToRetained.length; ++raw) {
      const retained: number = rawToRetained[raw]!;
      if (retained >= 0) rows[retained] = raw;
    }
  }
  // Solid boundary cycles, lid rims and globe poles share indices. An
  // attribute split with an explicit source keeps its first surviving row.
  const aliases: IAutoMovieMesh["physicalVertices"] = mesh.physicalVertices;
  let physicalVertices: number[] = rows;
  if (aliases) {
    const domains: Map<string, Map<number, number>> = new Map();
    physicalVertices = rows.map((raw: number, v: number): number => {
      const reference: number | null = aliases.vertices[v]!;
      if (reference === null) return raw;
      const source: IAutoMovieMeshPhysicalSource | undefined = aliases.sources[reference];
      if (!source)
        throw new Error(`Missing physical source for ${part} row ${raw}.`);
      let first: Map<number, number> | undefined = domains.get(source.domain);
      if (!first) {
        first = new Map();
        domains.set(source.domain, first);
      }
      const previous: number | undefined = first.get(source.id);
      if (previous !== undefined) return previous;
      first.set(source.id, raw);
      return raw;
    });
  }
  return {
    mesh: part,
    part,
    rows,
    physicalVertices,
    corrections: mesh.targets?.map((target): string => target.name) ?? [],
  };
}
