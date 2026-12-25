import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Write every pass of a curve that comes again. */
export function unrollPieces(
  curve: IAutoMovieStagedCurve,
): IAutoMovieStagedCurve {
  const { kind, width, times, coefficients, repeats } = curve;
  if (repeats === undefined) return curve;
  const knots: number[] = [times[0]!];
  const all: Float64Array = new Float64Array(
    repeats.count * coefficients.length,
  );
  for (let pass: number = 0; pass < repeats.count; ++pass) {
    const first: number = pass * coefficients.length;
    all.set(coefficients, first);
    for (let piece: number = 0; piece < times.length - 1; ++piece) {
      knots.push(
        AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
          times,
          piece + 1,
          pass,
        ),
      );
      for (let component: number = 0; component < width; ++component)
        all[first +
        4 * (width * piece +
        component)]! += pass * repeats.rise[component]!;
    }
  }
  return { kind, width, times: Float64Array.from(knots), coefficients: all };
}
