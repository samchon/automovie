import type { IAutoMoviePlanarPoint } from "@automovie/interface";
import { planarRounding } from "../planar-area/planarRounding";
import { planarSide } from "./planarSide";

export function pointOnSegment(
  point: IAutoMoviePlanarPoint,
  from: IAutoMoviePlanarPoint,
  to: IAutoMoviePlanarPoint,
): boolean {
  const rounding: number = 2 * planarRounding([point, from, to], "x", "y");
  return (
    point.x >= Math.min(from.x, to.x) - rounding &&
    point.x <= Math.max(from.x, to.x) + rounding &&
    point.y >= Math.min(from.y, to.y) - rounding &&
    point.y <= Math.max(from.y, to.y) + rounding &&
    planarSide(from, to, point) === 0
  );
}
