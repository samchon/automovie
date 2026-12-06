import type { IAutoMovieDrawingRange } from "@automovie/interface";

export function drawingRange(
  values: Iterable<number>,
): IAutoMovieDrawingRange.IResult {
  let min: number = Number.POSITIVE_INFINITY;
  let max: number = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return { min, max };
}
