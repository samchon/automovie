import type { IAutoMovieEnvironmentEnclosed, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { mergeConvexPolygons } from "../model-form/mergeConvexPolygons";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { compareSweepCorners } from "./compareSweepCorners";
import { sweepRings } from "./sweepRings";

/** Partition the carried section so each shared wall uses the same diagonal as the enclosed region. */
export function sweepCells(
  sweep: NonNullable<IAutoMovieEnvironmentEnclosed["sweep"]>, frame: IAutoMovieRigidTransform,
): IAutoMovieVector3[][] {
  const { path, section } = sweep;
  const cut = triangulateRegion(section, [], "Gallery section");
  if (!cut.success || path.length < 2) return [];
  const world = preparePoint(frame);
  const { points, triangles } = cut.value;
  const rings = sweepRings(path, points).map((ring) => ring.map(world));
  const cells: IAutoMovieVector3[][] = [];
  if (rings.length === 2) {
    const indices = new Map(points.map((p, i) => [p, i]));
    for (const loop of mergeConvexPolygons(points, triangles))
      cells.push(loop.flatMap((p) => [rings[0]![indices.get(p)!]!, rings[1]![indices.get(p)!]!]));
    return cells;
  }
  for (let j = 0; j < triangles.length; j += 3) {
    const order = triangles.slice(j, j + 3).sort((x, y) => compareSweepCorners(points[x]!, points[y]!));
    const p = order[0]!;
    const q = order[1]!;
    const r = order[2]!;
    for (let i = 1; i < rings.length; ++i) {
      const a = rings[i - 1]!;
      const b = rings[i]!;
      cells.push([a[p]!, a[q]!, a[r]!, b[r]!],
        [a[p]!, a[q]!, b[q]!, b[r]!], [a[p]!, b[p]!, b[q]!, b[r]!]);
    }
  }
  return cells;
}
