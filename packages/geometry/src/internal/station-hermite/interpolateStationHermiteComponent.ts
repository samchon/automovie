import type { IAutoMovieStationHermite } from "../../geometry/curve/IAutoMovieStationHermite";


/** Weighted sum of one component of two layer ends; absent curvatures add 0. */
export function interpolateStationHermiteComponent(
  a: IAutoMovieStationHermite.IEnd,
  b: IAutoMovieStationHermite.IEnd,
  w: readonly number[],
  k: number,
): number {
  return (
    w[0]! * a.value[k]! +
    w[1]! * a.slope[k]! +
    (a.curvature === undefined ? 0 : w[2]! * a.curvature[k]!) +
    (b.curvature === undefined ? 0 : w[3]! * b.curvature[k]!) +
    w[4]! * b.slope[k]! +
    w[5]! * b.value[k]!
  );
}
