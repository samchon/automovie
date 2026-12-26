import { AutoMovieGeometryMeshTopologyOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
} from "@automovie/interface";


// The indexed construction has already joined its material seams. A row
// without an alias remains its own point even after rounding or posing. All
// such rows of a part are one run of points.
export function humanSkinPhysicalRows(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "eyeMeshes" | "mouthMeshes" | "revision">,
  emit: (mesh: IAutoMovieMesh, rows: IAutoMovieMeshPhysicalVertices) => void,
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
    const sources: IAutoMovieMeshPhysicalVertices["sources"] = existing?.sources ?? [];
    const first: number = AutoMovieGeometryMeshTopologyOperations.preparePhysicalSources(sources).count;
    if (existing) {
      if (existing.vertices.length !== count)
        throw new Error(`Missing physical rows for ${name}.`);
      let complete: boolean = true;
      for (const row of existing.vertices)
        if (row === null) complete = false;
        else if (row >= first)
          throw new Error(`Missing physical source for ${name}.`);
      if (complete) {
        emit(mesh, existing);
        continue;
      }
    }
    const prefix: string = `human.skin.row.${prepared.revision}.${name}`;
    let domain: string = prefix;
    for (let suffix: number = 1; occupied.has(domain); ++suffix)
      domain = prefix + "." + suffix;
    occupied.add(domain);
    const vertices: number[] = new Array<number>(count);
    let own: number = 0;
    for (let v: number = 0; v < count; ++v)
      vertices[v] = existing?.vertices[v] ?? first + own++;
    emit(mesh, { sources: [...sources, { domain, id: 0, count: own }], vertices });
  }
}
