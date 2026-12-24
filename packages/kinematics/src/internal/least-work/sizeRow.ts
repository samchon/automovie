import type { AutoMovieStagingUnit } from "@automovie/interface";

import type { ISampledRow } from "./ISampledRow";

/** Compare one number with a constant range. */
export function sizeRow(
  part: string,
  unit: AutoMovieStagingUnit,
  value: number,
  [least, most]: readonly [number, number],
  tolerance: number,
): ISampledRow {
  return {
    part,
    pair: -1,
    unit,
    value,
    least,
    most,
    tolerance,
    change: null,
    leastRate: 0,
    mostRate: 0,
  };
}
