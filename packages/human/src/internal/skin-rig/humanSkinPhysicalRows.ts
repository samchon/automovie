import type { IAutoMovieMesh, IAutoMovieMeshPhysicalVertices } from "@automovie/interface";

import { viewPreparedMesh } from "./archive/viewPreparedMesh";

// The indexed construction has already joined its material seams. A row
// without an alias remains its own point even after rounding or posing.
export function humanSkinPhysicalRows(
  mesh: IAutoMovieMesh,
  part: string,
): IAutoMovieMeshPhysicalVertices {
  const count: number = viewPreparedMesh(mesh).positions.length / 3;
  const existing: IAutoMovieMeshPhysicalVertices | undefined = mesh.physicalVertices;
  if (existing && existing.vertices.length !== count)
    throw new Error(`Missing physical rows for ${part}.`);
  if (existing) {
    let complete: boolean = true;
    for (const row of existing.vertices)
      if (row === null) complete = false;
      else if (!existing.sources[row]) throw new Error(`Missing physical source for ${part}.`);
    if (complete) return existing;
  }
  const domain: string = "human.skin.row." + part;
  const sources: IAutoMovieMeshPhysicalVertices["sources"] = existing?.sources.slice() ?? [];
  const vertices: number[] = new Array<number>(count);
  for (let v: number = 0; v < count; ++v)
    vertices[v] = existing?.vertices[v] ?? sources.push({ domain, id: v }) - 1;
  return { sources, vertices };
}
