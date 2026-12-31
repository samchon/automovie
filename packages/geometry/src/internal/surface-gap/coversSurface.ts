import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISurfaceFeature } from "./ISurfaceFeature";

/**
 * Whether one edge or face among the features of a surface holds two places in the plane of
 * touch, and with them all between.
 *
 * @param close Metres within which a place lies on a feature.
 */
export function coversSurface(
  features: readonly ISurfaceFeature[],
  pu: number,
  pv: number,
  qu: number,
  qv: number,
  close: number,
): boolean {
  return features.some(({ points, box }) =>
    points.length > 2 && holds(points, box, pu, pv, close) && holds(points, box, qu, qv, close));
}

function holds(
  points: Float64Array,
  box: ISurfaceFeature["box"],
  u: number,
  v: number,
  close: number,
): boolean {
  if (u < box[0] - close || v < box[1] - close || u > box[2] + close || v > box[3] + close) return false;
  const face: boolean = points.length > 4;
  for (let i: number = 0; i < (face ? points.length : 2); i += 2) {
    const j: number = i + 2 < points.length ? i + 2 : 0;
    const du: number = points[j]! - points[i]!, dv: number = points[j + 1]! - points[i + 1]!;
    const long: number = hypotBinary64(du, dv);
    const inside: number = du * (v - points[i + 1]!) - dv * (u - points[i]!);
    if (inside < -close * long) return false;
    // The box ends a segment, whose width is only the tolerance.
    if (!face && inside > close * long) return false;
  }
  return true;
}
