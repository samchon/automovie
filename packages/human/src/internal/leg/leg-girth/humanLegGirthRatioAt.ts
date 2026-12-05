import type { IAutoMovieHumanLegGirth } from "@automovie/interface";

/**
 * A table's ratio at a share: linear between its two rows either side, held
 * at the end rows past them.
 *
 * @param table Rows `[share, ratio]` by increasing share.
 * @param share The share read.
 */
export function humanLegGirthRatioAt(
  table: IAutoMovieHumanLegGirth.RatioAtTable,
  share: number,
): number {
  if (share <= table[0]![0]) return table[0]![1];
  for (let i: number = 1; i < table.length; i++) {
    const [s0, r0]: readonly [number, number] = table[i - 1]!;
    const [s1, r1]: readonly [number, number] = table[i]!;
    if (share <= s1) return r0 + ((r1 - r0) * (share - s0)) / (s1 - s0);
  }
  return table[table.length - 1]![1];
}
