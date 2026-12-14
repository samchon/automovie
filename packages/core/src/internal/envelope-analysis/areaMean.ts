import type { IAutoMovieEnvelopeAssembly } from "@automovie/interface";

/*
 * Area-weighted mean of one value per assembly, in that value's unit.
 *
 * The quotient of summed products and summed areas is returned whenever
 * neither sum overflowed. Finite areas or products can sum past binary64
 * although the mean lies between the extreme values, and the quotient would
 * then read 0 or NaN. In that case the areas are divided by the largest one
 * and normalized into convex weights first. An infinite value keeps the mean
 * infinite either way.
 *
 * At most three O(N) folds use constant extra storage and retain nothing.
 */
export function areaMean<Entry extends { assembly: IAutoMovieEnvelopeAssembly }>(
  entries: readonly Entry[],
  value: (entry: Entry) => number,
): number {
  let weighted: number = 0;
  let area: number = 0;
  for (const entry of entries) {
    weighted += value(entry) * entry.assembly.area;
    area += entry.assembly.area;
  }
  if (Math.abs(weighted) !== Infinity && area !== Infinity)
    return weighted / area;
  const largest: number = Math.max(
    ...entries.map((entry: Entry): number => entry.assembly.area),
  );
  const total: number = entries.reduce(
    (sum: number, entry: Entry): number => sum + entry.assembly.area / largest,
    0,
  );
  return entries.reduce(
    (sum: number, entry: Entry): number =>
      sum + value(entry) * (entry.assembly.area / largest / total),
    0,
  );
}
