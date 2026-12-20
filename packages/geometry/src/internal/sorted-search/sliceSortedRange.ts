import { searchSorted } from "./searchSorted";

/** Copy the nondecreasing numbers inside a closed range. */
export function sliceSortedRange(
  values: readonly number[],
  minimum: number,
  maximum: number,
): number[] {
  return values.slice(
    searchSorted(values, minimum, "left"),
    searchSorted(values, maximum, "right"),
  );
}
