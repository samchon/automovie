import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type { IAutoMovieAngleRange } from "@automovie/interface";

import { SECTOR_ROUNDOFF } from "./SECTOR_ROUNDOFF";

const DEG2RAD = AutoMovieGeometryQuaternion.DEG2RAD;

/**
 * The largest dot of a planar direction with any point on a short unit arc.
 */
export function prepareChordArc(
  range: IAutoMovieAngleRange,
  sign: number,
): ((x: number, y: number) => number) | undefined {
  if (!(range.min <= range.max)) return undefined;
  const a: number = sign * range.min * DEG2RAD;
  const b: number = sign * range.max * DEG2RAD;
  const low: number = Math.min(a, b);
  const high: number = Math.max(a, b);
  if (low < -2 * Math.PI || high > 2 * Math.PI || high - low >= Math.PI)
    return undefined;
  const lowX: number = Math.cos(low);
  const lowY: number = Math.sin(low);
  const highX: number = Math.cos(high);
  const highY: number = Math.sin(high);
  return (x: number, y: number): number =>
    lowX * y - lowY * x >= -SECTOR_ROUNDOFF &&
    x * highY - y * highX >= -SECTOR_ROUNDOFF
      ? Math.sqrt(x * x + y * y)
      : Math.max(x * lowX + y * lowY, x * highX + y * highY);
}
