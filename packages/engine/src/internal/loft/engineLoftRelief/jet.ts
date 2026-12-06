import type { IAutoMovieLoftRelief } from "@automovie/interface";

import { field } from "./field";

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
  const D: number[] =
    relief.shift === undefined
      ? [0, 0, 0, 0, 0, 0]
      : field(relief, relief.shift, s, t);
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
