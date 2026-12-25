import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";

/**
 * Find the number of which most is missing at a second, counted in its tolerance.
 *
 * Positional axes (`x`, `y`, `z` in metres) are also weighed by their combined Euclidean
 * distance so a 3D place tolerance is rotation-invariant rather than an axis-aligned box.
 */
export function weighRows(
  second: number,
  rows: readonly ISampledRow[],
): ISampled {
  let found: ISampled = { second, rows, worst: null, remains: 0, weight: 0 };
  let posWeightSq: number = 0;
  let posRemainsSq: number = 0;
  let posCount: number = 0;
  let posWorst: ISampledRow | null = null;
  let posWorstWeight: number = 0;
  let posWorstSign: number = 1;
  for (const row of rows) {
    const remains: number = row.value > row.most
      ? row.value - row.most
      : Math.min(row.value - row.least, 0);
    const weight: number = Math.abs(remains) / row.tolerance;
    if (found.worst === null || weight > found.weight)
      found = { second, rows, worst: row, remains, weight };
    if (
      remains !== 0 &&
      row.unit === "m" &&
      (row.part === "x" || row.part === "y" || row.part === "z")
    ) {
      ++posCount;
      posWeightSq += weight * weight;
      posRemainsSq += remains * remains;
      if (posWorst === null || weight > posWorstWeight) {
        posWorst = row;
        posWorstWeight = weight;
        posWorstSign = remains < 0 ? -1 : 1;
      }
    }
  }
  if (posCount >= 2 && posWorst !== null) {
    const combinedWeight: number = Math.sqrt(posWeightSq);
    if (combinedWeight > found.weight)
      found = {
        second,
        rows,
        worst: posWorst,
        remains: posWorstSign * Math.sqrt(posRemainsSq),
        weight: combinedWeight,
      };
  }
  return found;
}
