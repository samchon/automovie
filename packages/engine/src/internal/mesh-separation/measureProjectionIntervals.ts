import type {
  IAutoMovieProjectionIntervals,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measureProjectionInterval } from "./measureProjectionInterval";
import { measureProjectionNormUpper } from "./measureProjectionNormUpper";

/**
 * Enclose projections onto the supplied direction after scaling its largest component to one.
 *
 * The origin defaults to the first point. A zero direction produces zero intervals
 * and a zero norm. Outward rounding preserves the bound in the supplied metre frame.
 */
export function measureProjectionIntervals(
  points: readonly IAutoMovieVector3[],
  raw: IAutoMovieVector3,
  origin: IAutoMovieVector3 = points[0]!,
): IAutoMovieProjectionIntervals {
  if (points.length === 0)
    throw new Error("Projection intervals require nonempty points.");
  const scale: number = Math.max(
    Math.abs(raw.x),
    Math.abs(raw.y),
    Math.abs(raw.z),
  );
  if (scale === 0)
    return {
      intervals: points.map((): [number, number] => [0, 0]),
      normUpper: 0,
    };
  const direction: IAutoMovieVector3 = {
    x: raw.x / scale,
    y: raw.y / scale,
    z: raw.z / scale,
  };
  const normUpper: number = measureProjectionNormUpper(direction);
  const intervals: [number, number][] = points.map(
    (point: IAutoMovieVector3): [number, number] =>
      measureProjectionInterval(point, direction, origin),
  );
  return { intervals, normUpper };
}
