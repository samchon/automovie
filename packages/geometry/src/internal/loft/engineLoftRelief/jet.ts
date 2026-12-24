
import { field } from "./field";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";

/**
 * Read a relief's height jet up to second order, through its station shift.
 *
 * Entries follow `[f, f_s, f_t, f_ss, f_st, f_tt]`.
 */
export function jet(
  relief: IAutoMovieLoftRelief,
  s: number,
  t: number,
): number[] {
  const s0: number = relief.stations.start;
  const s1: number = relief.stations.end;
  if (s <= s0 || s >= s1) return [0, 0, 0, 0, 0, 0];
  if (relief.shift === undefined) return field(relief, relief.heights, s, t);
  const D: number[] = field(relief, relief.shift, s, t);
  const d: number[] = field(relief, relief.heights, s + D[0]!, t);
  const a: number = 1 + D[1]!;
  return [
    d[0]!,
    d[1]! * a,
    d[1]! * D[2]! + d[2]!,
    d[3]! * a * a + d[1]! * D[3]!,
    d[3]! * a * D[2]! + d[4]! * a + d[1]! * D[4]!,
    d[3]! * D[2]! * D[2]! + 2 * d[4]! * D[2]! + d[5]! + d[1]! * D[5]!,
  ];
}
