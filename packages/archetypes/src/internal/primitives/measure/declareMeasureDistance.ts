import type { IAutoMovieModelDistance } from "@automovie/interface";

/** Name perpendicular offsets without evaluating their Euclidean length. */
export function declareMeasureDistance<Dimension extends string>(
  offsets: IAutoMovieModelDistance<Dimension>["offsets"],
): IAutoMovieModelDistance<Dimension> {
  return { type: "distance", offsets };
}
