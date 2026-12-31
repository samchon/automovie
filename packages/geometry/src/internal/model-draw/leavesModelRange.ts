import type { IModelRange } from "./IModelRange";

/** Whether a size lies past an end of its range by more than the rounding of that end. */
export function leavesModelRange(
  size: number, { band, minimumError, maximumError }: IModelRange,
): boolean {
  return size < band.minimum - minimumError || size > band.maximum + maximumError;
}
