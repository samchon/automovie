import type { IAutoMovieProfilePoint, IAutoMovieVector3 } from "@automovie/interface";
import { offsetPlanarMiter } from "./offsetPlanarMiter";

/**
 * A counter-clockwise hull grown outward by a distance with mitred corners,
 * which holds every point within that distance of the hull; a point or a
 * segment grows into a square or a rectangle about it.
 */
export function mitrePassageSearch(
  hull: readonly IAutoMovieVector3[],
  distance: number,
): IAutoMovieVector3[] {
  if (distance === 0) return [...hull];
  if (hull.length < 3) {
    const a: IAutoMovieVector3 = hull[0]!;
    const b: IAutoMovieVector3 = hull[hull.length - 1]!;
    const length: number = Math.hypot(b.x - a.x, b.z - a.z);
    const ux: number = length > 0 ? (b.x - a.x) / length : 1;
    const uz: number = length > 0 ? (b.z - a.z) / length : 0;
    function corner(
      from: IAutoMovieVector3,
      along: number,
      across: number,
    ): IAutoMovieVector3 {
      return {
        x: from.x + distance * (along * ux - across * uz),
        y: 0,
        z: from.z + distance * (along * uz + across * ux),
      };
    }
    return [
      corner(a, -1, -1),
      corner(b, 1, -1),
      corner(b, 1, 1),
      corner(a, -1, 1),
    ];
  }
  // Each edge's outward normal is its direction turned clockwise, the side away from a counter-clockwise interior.
  function normal(k: number): IAutoMovieProfilePoint {
    const from: IAutoMovieVector3 = hull[k]!;
    const to: IAutoMovieVector3 = hull[(k + 1) % hull.length]!;
    const length: number = Math.hypot(to.x - from.x, to.z - from.z);
    return {
      x: (to.z - from.z) / length,
      y: -(to.x - from.x) / length,
    };
  }
  return hull.map(
    (vertex: IAutoMovieVector3, k: number): IAutoMovieVector3 => {
      const corner: IAutoMovieProfilePoint = offsetPlanarMiter(
        { x: vertex.x, y: vertex.z },
        normal((k + hull.length - 1) % hull.length),
        normal(k),
        distance,
      );
      return { x: corner.x, y: 0, z: corner.y };
    },
  );
}
