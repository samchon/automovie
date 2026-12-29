import { AutoMovieGeometryMeshTopologyOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
} from "@automovie/interface";

/**
 * Publish each part's physical rows and their total source count in order.
 * The indexed construction has joined its material seams. Unassigned rows
 * stay distinct after rounding or posing, in one new run per part.
 */
export function humanSkinPhysicalRows(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "eyeMeshes" | "mouthMeshes" | "revision">,
  emit: (
    mesh: IAutoMovieMesh,
    rows: IAutoMovieMeshPhysicalVertices,
    count: number,
  ) => void,
): void {
  const parts = [
    { name: "body", mesh: prepared.bodyMesh },
    ...prepared.eyeMeshes,
    ...prepared.mouthMeshes,
  ];
  const tables = parts.map(({ mesh }) => mesh.physicalVertices);
  // A source on any part can already claim a generated name. Reserve all
  // explicit domains before assigning the remaining rows in part order.
  const occupied: Set<string> = new Set();
  for (const table of tables)
    if (table) for (const { domain } of table.sources) occupied.add(domain);
  for (const [index, { mesh, name }] of parts.entries()) {
    const count: number = mesh.positions.length / 3;
    const existing: IAutoMovieMeshPhysicalVertices | undefined = tables[index];
    const sources: IAutoMovieMeshPhysicalVertices["sources"] = existing?.sources ??
      [];
    const first: number = AutoMovieGeometryMeshTopologyOperations.countPhysicalSources(
      sources,
    )!;
    let own: number = count;
    if (existing) {
      if (existing.vertices.length !== count)
        throw new Error(`Missing physical rows for ${name}.`);
      own = 0;
      for (const row of existing.vertices)
        if (row === null) ++own;
        else if (!Number.isSafeInteger(row) || row < 0 || row >= first)
          throw new Error(`Missing physical source for ${name}.`);
    }
    if (own === 0) {
      emit(mesh, existing ?? { sources: [], vertices: [] }, first);
      continue;
    }
    if (own > Number.MAX_SAFE_INTEGER - first)
      throw new Error(`Too many physical sources for ${name}.`);
    const prefix: string = `human.skin.row.${prepared.revision}.${name}`;
    let domain: string = prefix;
    for (let suffix: number = 1; occupied.has(domain); ++suffix)
      domain = prefix + "." + suffix;
    occupied.add(domain);
    const vertices: number[] = new Array<number>(count);
    let next: number = first;
    for (let v: number = 0; v < count; ++v)
      vertices[v] = existing?.vertices[v] ?? next++;
    const nextSources: IAutoMovieMeshPhysicalVertices["sources"] = [
      ...sources,
      Object.freeze({ domain, id: 0, count: own }),
    ];
    Object.freeze(nextSources);
    Object.freeze(vertices);
    const rows: IAutoMovieMeshPhysicalVertices = {
      sources: nextSources,
      vertices,
    };
    Object.freeze(rows);
    emit(mesh, rows, next);
  }
}
