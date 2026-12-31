import { AutoMovieGeometryMeshTopologyOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
} from "@automovie/interface";

import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import { indexHumanRims } from "../skin-net/indexHumanRims";

/**
 * Publish each part's physical rows and their total source count in order.
 * The indexed construction has joined its material seams. Unassigned rows
 * stay distinct after rounding or posing, in one new run per part.
 */
export function humanSkinPhysicalRows(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "eyeMeshes" | "mouthMeshes" | "revision"> & {
    readonly surfaceNet?: IHumanSurfaceNet;
  },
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
    // References index runs. Distinct offsets can still name the same
    // point when two source runs overlap in one domain.
    const lookup = index === 0 && prepared.surfaceNet && existing
      ? AutoMovieGeometryMeshTopologyOperations.preparePhysicalSources(sources)
      : undefined;
    const first: number = lookup?.count ?? AutoMovieGeometryMeshTopologyOperations.countPhysicalSources(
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
      // The input is the unsplit body. A shared commissure already has
      // one row, while distinct material rows may touch but cannot alias.
      if (lookup && prepared.surfaceNet) {
        const claimed = new Map<string, Set<number>>();
        const rows = new Set(indexHumanRims(prepared.surfaceNet, count).keys());
        for (const path of prepared.surfaceNet.splits)
          for (const v of path) rows.add(v);
        for (const { edges } of prepared.surfaceNet.cuts ?? [])
          for (const v of edges) rows.add(v);
        for (const v of rows) {
          const source = existing.vertices[v]!;
          if (source === null) continue;
          const { domain, id } = lookup.at(source);
          let ids = claimed.get(domain);
          if (!ids) claimed.set(domain, ids = new Set<number>());
          if (ids.has(id))
            throw new Error(`Physical source ${source} merges separate rim rows.`);
          ids.add(id);
        }
        // A row outside the recorded paths can also weld a traced point
        // to another sheet. Unrelated source aliases are left alone.
        if (claimed.size)
          for (let v = 0; v < count; ++v) {
            const source = existing.vertices[v]!;
            if (source === null || rows.has(v)) continue;
            const { domain, id } = lookup.at(source);
            if (claimed.get(domain)?.has(id))
              throw new Error(`Physical source ${source} merges a rim or split with body row ${v}.`);
          }
      }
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
