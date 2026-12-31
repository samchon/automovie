import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { mergeConvexPolygons } from "../model-form/mergeConvexPolygons";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { equals } from "../vectors/vector3";
import { compareSweepCorners } from "./compareSweepCorners";

/** Partition the carried section so each shared wall uses the same diagonal as the enclosed region. */
export function sweepCells(
  section: readonly IAutoMovieVector2[],
  rings: readonly (readonly IAutoMovieVector3[])[],
): IAutoMovieVector3[][] {
  const cut = triangulateRegion(section, [], "Gallery section");
  if (!cut.success) return [];
  const { points, triangles, sourceIndices } = cut.value;
  const cells: IAutoMovieVector3[][] = [];
  if (rings.length === 2) {
    const indices = new Map(points.map((p, i) => [p, sourceIndices[i]!]));
    for (const loop of mergeConvexPolygons(points, triangles))
      cells.push(loop.flatMap((p) => [rings[0]![indices.get(p)!]!, rings[1]![indices.get(p)!]!]));
    return cells;
  }
  for (let j = 0; j < triangles.length; j += 3) {
    const order = triangles.slice(j, j + 3).sort((x, y) => compareSweepCorners(points[x]!, points[y]!));
    const p = sourceIndices[order[0]!]!;
    const q = sourceIndices[order[1]!]!;
    const r = sourceIndices[order[2]!]!;
    for (let i = 1; i < rings.length; ++i) {
      const a = rings[i - 1]!;
      const b = rings[i]!;
      // Each tetrahedron has one longitudinal edge. At a closed edge it has no volume.
      if (!equals(a[r]!, b[r]!)) cells.push([a[p]!, a[q]!, a[r]!, b[r]!]);
      if (!equals(a[q]!, b[q]!)) cells.push([a[p]!, a[q]!, b[q]!, b[r]!]);
      if (!equals(a[p]!, b[p]!)) cells.push([a[p]!, b[p]!, b[q]!, b[r]!]);
    }
  }
  return cells;
}
