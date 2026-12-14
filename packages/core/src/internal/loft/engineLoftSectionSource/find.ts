import type { IAutoMovieLoftSectionSourceBinding } from "@automovie/interface";

/**
 * Find the original binding of a station.
 *
 * Clipping leaves evaluation unchanged.
 */
export function find(
  rows: readonly IAutoMovieLoftSectionSourceBinding[],
  station: number,
): IAutoMovieLoftSectionSourceBinding | null {
  let low: number = 0;
  let high: number = rows.length;
  while (low < high) {
    const middle: number = (low + high) >> 1;
    if (rows[middle]!.station < station) low = middle + 1;
    else high = middle;
  }
  return rows[low]?.station === station ? rows[low]! : null;
}
