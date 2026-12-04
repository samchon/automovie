import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/**
 * Ramer–Douglas–Peucker simplification of a route polyline.
 *
 * Ported whole from Godot Engine (MIT), `NavMeshQueries3D::
 * get_simplified_path_indices` and `simplify_path_segment` in
 * modules/navigation_3d/3d/nav_mesh_queries_3d.cpp:1332-1368 at 7c97c2977:
 * the tolerance is clamped to zero, the farthest interior point from the
 * chord is found by 3D point-to-segment distance, and the span is split there
 * when that distance exceeds the tolerance. Distances are compared unsquared
 * here, which orders them identically.
 *
 * One addition, which Godot does not need because its navmesh is already
 * eroded: `shortcut(a, b)` may veto dropping the points between `a` and `b`.
 * A floor leg passes its clearance test, so a chord that would cut a corner
 * closer than the radius keeps the corner however small the deviation. When
 * the veto fires on a span whose points all lie on the chord, the span is
 * split at its first interior point so the recursion still shrinks.
 *
 * The first and last points always survive. The input is not changed.
 */
export function builtRouteSimplify(
  points: readonly IAutoMovieVector3[],
  tolerance: number,
  shortcut: (a: IAutoMovieVector3, b: IAutoMovieVector3) => boolean,
): IAutoMovieVector3[] {
  if (points.length <= 2) return points.slice();
  const epsilon: number = Math.max(0, tolerance);
  const kept: number[] = [0];
  simplifySpan(points, 0, points.length - 1, epsilon, shortcut, kept);
  kept.push(points.length - 1);
  return kept.map((index: number): IAutoMovieVector3 => points[index]!);
}

/** Split a route span until each retained shortcut is admitted. */
function simplifySpan(
  points: readonly IAutoMovieVector3[],
  start: number,
  end: number,
  epsilon: number,
  shortcut: (a: IAutoMovieVector3, b: IAutoMovieVector3) => boolean,
  kept: number[],
): void {
  if (end - start < 2) return;
  const a: IAutoMovieVector3 = points[start]!;
  const b: IAutoMovieVector3 = points[end]!;
  const distance: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointSegmentDistanceSquared(a, b);
  let farthest: number = start;
  let squared: number = 0;
  for (let index: number = start + 1; index < end; ++index) {
    const offset: number = distance(points[index]!);
    if (offset > squared) {
      farthest = index;
      squared = offset;
    }
  }
  if (squared <= epsilon * epsilon && shortcut(a, b)) return;
  const split: number = farthest === start ? start + 1 : farthest;
  simplifySpan(points, start, split, epsilon, shortcut, kept);
  kept.push(split);
  simplifySpan(points, split, end, epsilon, shortcut, kept);
}
