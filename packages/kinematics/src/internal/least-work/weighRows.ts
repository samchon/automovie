import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";

/** Find the number of which most is missing at a second, counted in its tolerance. */
export function weighRows(
  second: number,
  rows: readonly ISampledRow[],
): ISampled {
  let found: ISampled = { second, rows, worst: null, remains: 0, weight: 0 };
  for (const row of rows) {
    const remains: number = row.value > row.most
      ? row.value - row.most
      : Math.min(row.value - row.least, 0);
    const weight: number = Math.abs(remains) / row.tolerance;
    if (found.worst === null || weight > found.weight)
      found = { second, rows, worst: row, remains, weight };
  }
  return found;
}
