import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The margin of stability along one horizontal direction: how far a point may
 * move that way before it leaves the convex hull of the support points, the
 * margin against a perturbation pushing it that way (Hof et al. 2005 measure
 * the margin along the perturbation's direction).
 * Parameter point: The point (a centre of mass or its extrapolation), world
 * metres; its height is ignored.
 * Parameter points: The support points.
 * Parameter direction: The direction, horizontal; normalized here.
 * Returns: Metres to the hull's edge along the direction; negative when the
 * point is outside the hull.
 */
export function humanBalanceAlong(
  point: IAutoMovieVector3,
  points: readonly IAutoMovieVector3[],
  direction: IAutoMovieVector3,
): number {
  const hull: IAutoMovieVector3[] = AutoMovieEngineMath.convexHull2D(points);
  const d: number = Math.hypot(direction.x, direction.z);
  const dx: number = direction.x / d;
  const dz: number = direction.z / d;
  let exit: number = -Infinity;
  for (let i: number = 0; i < hull.length; i++) {
    const a: IAutoMovieVector3 = hull[i]!;
    const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
    const ex: number = b.x - a.x;
    const ez: number = b.z - a.z;
    const denominator: number = dx * ez - dz * ex;
    if (Math.abs(denominator) < 1e-12) continue;
    const t: number =
      ((a.x - point.x) * ez - (a.z - point.z) * ex) / denominator;
    const u: number =
      ((a.x - point.x) * dz - (a.z - point.z) * dx) / denominator;
    if (u >= -1e-12 && u <= 1 + 1e-12) exit = Math.max(exit, t);
  }
  if (exit === -Infinity) return -Infinity;
  return hull.length >= 3 && AutoMovieEngineMath.pointInHull(point, hull)
    ? exit
    : -Math.abs(exit);
}
