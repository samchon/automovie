import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Write every pass of a curve that comes again. */
export function unrollPieces(
  curve: IAutoMovieStagedCurve,
): IAutoMovieStagedCurve {
  const { kind, width, times, coefficients, repeats } = curve;
  if (repeats === undefined) return curve;
  const pieces: number = times.length - 1;
  const knots: Float64Array = new Float64Array(repeats.count * pieces + 1);
  const all: Float64Array = new Float64Array(
    repeats.count * coefficients.length,
  );
  for (let pass: number = 0; pass < repeats.count; ++pass) {
    const first: number = pass * coefficients.length;
    all.set(coefficients, first);
    for (let piece: number = 0; piece < pieces; ++piece) {
      knots[pass * pieces + piece] =
        AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
          times,
          piece,
          pass,
        );
      for (let component: number = 0; component < width; ++component)
        all[first +
        4 * (width * piece +
        component)]! += pass * repeats.rise[component]!;
    }
  }
  knots[repeats.count * pieces] =
    AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
      times,
      pieces,
      repeats.count - 1,
    );
  const terminal = curve.terminal?.map((value, axis) => value + (repeats.count - 1) * repeats.rise[axis]!);
  return { kind, width, times: knots, coefficients: all, ...(terminal && { terminal }) };
}
