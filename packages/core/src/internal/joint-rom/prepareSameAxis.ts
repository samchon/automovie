import type { IAutoMovieAxisFrame } from "@automovie/interface";

/*
 * Prepare whether an axis's map is a range's own.
 */
export function prepareSameAxis(
  own: IAutoMovieAxisFrame | undefined,
): (axis: IAutoMovieAxisFrame | undefined) => boolean {
  return (axis: IAutoMovieAxisFrame | undefined): boolean =>
    axis === own ||
    (axis !== undefined &&
      own !== undefined &&
      axis.sign === own.sign &&
      axis.neutral === own.neutral);
}
