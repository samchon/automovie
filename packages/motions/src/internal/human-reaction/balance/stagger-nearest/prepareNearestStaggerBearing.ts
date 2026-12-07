import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { EdgeReader } from "./prepare-nearest-stagger-bearing/EdgeReader";
import { prepareEdge } from "./prepare-nearest-stagger-bearing/prepareEdge";

/**
 * Prepare one fixed outline for many queries.
 *
 * Each query reads the point of a convex support outline on the floor nearest
 * a point, where a stagger's centre of pressure is held (`StaggerPendulum`,
 * `staggerClose`): the point itself when it lies inside, else its projection
 * onto the nearest closed edge; the first strictly nearer edge wins a tie.
 *
 * @param outline The nonempty convex floor outline, copied, metres.
 * @returns The projection of each queried point onto the copied outline: the
 *   point itself inside, else the nearest edge point.
 */
export function prepareNearestStaggerBearing(
  outline: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const fixed: readonly IAutoMovieVector3[] = outline.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: point.x,
      y: point.y,
      z: point.z,
    }),
  );
  const edges: readonly EdgeReader[] = fixed.map(
    (a: IAutoMovieVector3, i: number): EdgeReader =>
      prepareEdge(a, fixed[(i + 1) % fixed.length]!),
  );
  const contains: ((point: IAutoMovieVector3) => boolean) | undefined =
    fixed.length >= 3
      ? AutoMovieEngineMath.preparePointInHull(fixed)
      : undefined;
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    if (contains?.(point) === true) return point;
    let best: IAutoMovieVector3 = fixed[0]!;
    let gap: number = Infinity;
    for (const edge of edges) {
      const q: IAutoMovieVector3 = edge(point);
      const d: number = AutoMovieEngineVector3.distance(point, q);
      if (d < gap) {
        gap = d;
        best = q;
      }
    }

    // The prepared outline's own corner is copied out, so no caller holds it.
    return best === fixed[0] ? { ...best } : best;
  };
}
