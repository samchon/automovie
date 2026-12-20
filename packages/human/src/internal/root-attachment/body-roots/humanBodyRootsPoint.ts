import { AutoMovieGeometrySplineCurve } from "@automovie/geometry";
import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

/**
 * Chart point and derivative of a root loop at loop parameter u; with a
 * winding, the phase turns once with u round the base's cap pole.
 */
export function humanBodyRootsPoint(
  root: readonly number[],
  u: number,
  winding: number = 0,
): IAutoMovieHumanBodyRoots.PointResult {
  const [s, t, ds, dt] = AutoMovieGeometrySplineCurve.evaluate(
    root,
    root.length / 2,
    u,
  );
  return [s, t + winding * u, ds, dt + winding];
}
