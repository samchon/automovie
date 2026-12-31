import type { IAutoMovieCountedGroup } from "@automovie/interface";

import { countCeiling } from "./countCeiling";

/** Check the raw input before adding any extra members. */
export function admittedCount(count: IAutoMovieCountedGroup.ICount): boolean {
  const most: number | undefined = countCeiling(count);
  return most !== undefined && Number.isSafeInteger(count.value) &&
    count.value >= count.least && count.value <= most &&
    (count.multipleOf === undefined || count.value % count.multipleOf === 0);
}
