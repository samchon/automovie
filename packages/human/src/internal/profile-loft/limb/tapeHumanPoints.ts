import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const convexHull2D: (
  points: readonly IAutoMovieVector3[],
) => IAutoMovieVector3[] = AutoMovieGeometryMath.prepareConvexHull2D();

/**
 * Length of a tape pulled tight round the points of a section, in their unit. It
 * spans the hollows, so it follows the convex hull.
 */
export function tapeHumanPoints(
  section: readonly (readonly [number, number])[],
): number {
  const hull: IAutoMovieVector3[] = convexHull2D(
    section.map(([x, z]): IAutoMovieVector3 => ({ x, y: 0, z })),
  );
  if (hull.length < 2) return 0;
  let length: number = 0;
  for (let i: number = 0; i < hull.length; ++i) {
    const current: IAutoMovieVector3 = hull[i]!;
    const next: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
    length += AutoMovieGeometryMath.hypot(next.x - current.x, next.z - current.z);
  }
  return length;
}
