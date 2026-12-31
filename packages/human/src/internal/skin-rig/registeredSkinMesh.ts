import { AutoMovieGeometryMeshTopologyOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModelProducts,
} from "@automovie/interface";

/** Resolve each physical point to its first surviving construction row. */
export function registeredSkinMesh(
  part: string,
  mesh: IAutoMovieMesh,
  rawToRetained: Int32Array | null,
): IAutoMovieModelProducts.IBindMesh {
  const count: number = mesh.positions.length / 3;
  const rows: number[] = new Array<number>(count);
  if (rawToRetained === null) {
    for (let v: number = 0; v < count; ++v) rows[v] = v;
  } else {
    let assigned: number = 0;
    for (let raw: number = 0; raw < rawToRetained.length; ++raw) {
      const retained: number = rawToRetained[raw]!;
      if (retained === -1) continue;
      if (retained < 0 || retained >= count || rows[retained] !== undefined)
        throw new Error(`Invalid retained row for ${part} vertex ${raw}.`);
      rows[retained] = raw;
      ++assigned;
    }
    if (assigned !== count)
      throw new Error(`Missing construction row for ${part}.`);
  }
  // Solid boundary cycles, lid rims and globe poles share indices. An
  // attribute split with an explicit source keeps its first surviving row.
  const aliases: IAutoMovieMesh["physicalVertices"] = mesh.physicalVertices;
  let physicalVertices: number[] = rows;
  if (aliases) {
    if (aliases.vertices.length !== count)
      throw new Error(`Missing physical rows for ${part}.`);
    const sources: AutoMovieGeometryMeshTopologyOperations.IPhysicalSources = AutoMovieGeometryMeshTopologyOperations.preparePhysicalSources(
      aliases.sources,
    );
    const domains: Map<string, Map<number, number>> = new Map();
    physicalVertices = rows.map((raw: number, v: number): number => {
      const reference: number | null = aliases.vertices[v]!;
      if (reference === null) return raw;
      if (
        !Number.isSafeInteger(reference) || reference < 0 || reference >= sources.count
      )
        throw new Error(`Missing physical source for ${part} row ${raw}.`);
      const { domain, id }: AutoMovieGeometryMeshTopologyOperations.IPhysicalSources.IPoint = sources.at(reference);
      let first: Map<number, number> | undefined = domains.get(domain);
      if (!first) {
        first = new Map();
        domains.set(domain, first);
      }
      const previous: number | undefined = first.get(id);
      if (previous !== undefined) return previous;
      first.set(id, raw);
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
