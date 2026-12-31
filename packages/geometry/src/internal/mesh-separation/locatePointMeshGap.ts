import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapSurface } from "./IMeshGapSurface";
import type { IPointMeshGapProbe } from "./IPointMeshGapProbe";
import { createPointMeshGapProbe } from "./createPointMeshGapProbe";
import { materializeMeshGapWitness } from "./materializeMeshGapWitness";
import { visitMeshGap } from "./visitMeshGap";

/**
 * Find the nearest place on a prepared triangle surface to one 3D point in the
 * same metre frame.
 *
 * Uses a reusable single-leaf `(p, p, p)` probe with the exact `visitMeshGap`
 * traversal and witness tie order of `locateMeshGap` on a single-triangle point
 * surface, without allocating a per-point hierarchy.
 *
 * @returns The distance, the query point as `first`, and the nearest place on
 * `surface` as `second`.
 */
export function locatePointMeshGap(
  point: ArrayLike<number>,
  surface: IMeshGapSurface,
  probe?: IPointMeshGapProbe,
): { distance: number; first: number[]; second: number[] } {
  const active: IPointMeshGapProbe = probe ?? createPointMeshGapProbe();
  const x: number = point[0]!;
  const y: number = point[1]!;
  const z: number = point[2]!;
  const coords: [number, number, number] = active.coords;
  coords[0] = x;
  coords[1] = y;
  coords[2] = z;
  const corners: Float64Array = active.corners;
  corners[0] = x;
  corners[1] = y;
  corners[2] = z;
  corners[3] = x;
  corners[4] = y;
  corners[5] = z;
  corners[6] = x;
  corners[7] = y;
  corners[8] = z;
  const best: IMeshGapBest = active.best;
  best.distance2 = Infinity;
  best.distance = undefined;
  best.exact = undefined;
  best.first = undefined;
  best.second = undefined;
  visitMeshGap(active.root, surface.root, best, active.scratch);
  const places: { first: number[]; second: number[] } =
    materializeMeshGapWitness(best.exact!);
  // Retain only the public numeric witness between probes.
  best.exact = undefined;
  return { distance: best.distance ?? Math.sqrt(best.distance2), ...places };
}
