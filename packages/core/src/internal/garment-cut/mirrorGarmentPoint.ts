import type { IAutoMovieVector2 } from "@automovie/interface";

/** A point's image in the chart's `Y` axis, without a negative zero. */
export function mirrorGarmentPoint({
  x,
  y,
}: IAutoMovieVector2): IAutoMovieVector2 {
  return { x: 0 - x, y };
}
