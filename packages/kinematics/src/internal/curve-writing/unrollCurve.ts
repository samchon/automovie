import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Write every pass of a curve that comes again as pieces of their own.
 *
 * No value changes. It is for what differs from pass to pass, such as a range that only the last
 * ones leave. Everything else keeps the one pass, which costs less.
 */
export function unrollCurve(
  curve: IAutoMovieStagedCurve,
): IAutoMovieStagedCurve {
  const { kind, width, times, coefficients, repeats } = curve;
  if (repeats === undefined) return curve;
  const { count, rise } = repeats;
  const pieces: number = times.length - 1;
  const seconds: Float64Array = new Float64Array(count * pieces + 1);
  const all: Float64Array = new Float64Array(count * coefficients.length);
  for (let pass: number = 0; pass < count; ++pass) {
    for (let piece: number = 0; piece < pieces; ++piece)
      seconds[pass * pieces +
        piece] =
        AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece, pass);
    all.set(coefficients, pass * coefficients.length);
    for (let piece: number = 0; piece < pieces; ++piece)
      for (let component: number = 0; component < width; ++component)
        all[pass * coefficients.length +
          4 * (width * piece +
          component)]! +=
          pass * rise[component]!;
  }
  seconds[count *
    pieces] =
    AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, pieces, count - 1);
  return { kind, width, times: seconds, coefficients: all };
}
