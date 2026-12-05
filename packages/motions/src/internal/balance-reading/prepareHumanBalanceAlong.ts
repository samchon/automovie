import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read signed metres to the support hull's exit along a horizontal direction.
 *
 * The point's height and the direction's magnitude have no effect. An
 * outside point is negative, and a line that misses the hull has no exit.
 *
 * @param points World support points in metres.
 * @param direction Horizontal direction of the perturbation.
 * @returns The directional margin of a world point.
 */
export function prepareHumanBalanceAlong(
  points: readonly IAutoMovieVector3[],
  direction: IAutoMovieVector3,
): (point: IAutoMovieVector3) => number {
  const hull: IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D()(points);
  const d: number = Math.hypot(direction.x, direction.z);
  const dx: number = direction.x / d;
  const dz: number = direction.z / d;
  const edges: readonly IEdge[] = hull
    .map((a: IAutoMovieVector3, i: number): IEdge => {
      const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
      const ex: number = b.x - a.x;
      const ez: number = b.z - a.z;
      return { a, ex, ez, denominator: dx * ez - dz * ex };
    })
    .filter((edge: IEdge): boolean => !(Math.abs(edge.denominator) < 1e-12));
  const inside: (point: IAutoMovieVector3) => boolean =
    AutoMovieEngineMath.preparePointInHull(hull);
  return (point: IAutoMovieVector3): number => {
    let exit: number = -Infinity;
    for (const { a, ex, ez, denominator } of edges) {
      const away: number =
        ((a.x - point.x) * ez - (a.z - point.z) * ex) / denominator;
      const u: number =
        ((a.x - point.x) * dz - (a.z - point.z) * dx) / denominator;
      if (u >= -1e-12 && u <= 1 + 1e-12) exit = Math.max(exit, away);
    }
    if (exit === -Infinity) return -Infinity;
    return inside(point) ? exit : -Math.abs(exit);
  };
}

/**
 * An edge of the hull that the direction crosses: its first corner, its run
 * and the determinant of the direction with it.
 */
interface IEdge {
  a: IAutoMovieVector3;
  ex: number;
  ez: number;
  denominator: number;
}
