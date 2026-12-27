import type { IAutoMovieVector3 } from "@automovie/interface";

/** One of the points that lie one after the other in a list. */
export function readCorner(
  values: Float64Array,
  corner: number,
): IAutoMovieVector3 {
  return {
    x: values[3 * corner]!,
    y: values[3 * corner + 1]!,
    z: values[3 * corner + 2]!,
  };
}
