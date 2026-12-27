import type { IAutoMovieGarmentLimit } from "@automovie/interface";

/** The count cannot exceed the number of whole units it contains. */
export function garmentCount(
  path: string,
  value: number,
  minimum: number,
): IAutoMovieGarmentLimit {
  return {
    path,
    value,
    minimum,
    maximum: Math.floor(value),
    reason: `the count must be a whole number of at least ${minimum}`,
  };
}
