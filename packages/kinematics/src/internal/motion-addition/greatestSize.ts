import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** The greatest distance of a curve of one number from 0. */
export function greatestSize(
  { times, coefficients, repeats }: IAutoMovieStagedCurve,
): number {
  const shift: number = repeats === undefined
    ? 0
    : (repeats.count - 1) * repeats.rise[0]!;
  let greatest: number = 0;
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
      coefficients,
      4 * piece,
      0,
      times[piece + 1]! - times[piece]!,
    );
    greatest = Math.max(
      greatest,
      -range.least,
      range.greatest,
      -(range.least + shift),
      range.greatest + shift,
    );
  }
  return greatest;
}
