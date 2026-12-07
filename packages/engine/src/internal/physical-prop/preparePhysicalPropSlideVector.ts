import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepare an offset for the three packed components from it.
 */
export function preparePhysicalPropSlideVector(
  offset: number,
): (values: readonly number[]) => IAutoMovieVector3 {
  return (values: readonly number[]): IAutoMovieVector3 => ({
    x: values[offset]!,
    y: values[offset + 1]!,
    z: values[offset + 2]!,
  });
}
