import { rowPlane } from "../staging-reporting/rowPlane";
import { restartCubic } from "./restartCubic";

/**
 * Compose the table on the selected side of a row after restarting the leader.
 * Keep the low part of the restart until the row's abscissa is subtracted.
 * Movement can be smaller than a step at the origin, or cancel the origin.
 *
 * @param inside Offset from the restart to a point inside this plane.
 */
export function tableCubic(
  leader: Float64Array,
  from: number,
  inside: number,
  rows: Float64Array,
  width: number,
  column: number,
): Float64Array {
  const curve = restartCubic(leader, from);
  const start = leader[0]!;
  const moved = from * (leader[1]! + from * (leader[2]! + from * leader[3]!));
  const value = curve[0]!;
  const shift = value - start;
  const low = start - (value - shift) + (moved - shift);
  const change = inside * (curve[1]! + inside * (curve[2]! + inside * curve[3]!));
  const line = rowPlane(rows, width, column, value, low + change);
  const slope = line.slopes[0]!;
  if (slope === 0) return Float64Array.of(line.base, 0, 0, 0);
  curve[0] = line.base + slope * (value - line.origin![0]! + low);
  for (let i = 1; i < 4; ++i) curve[i]! *= slope;
  return curve;
}
