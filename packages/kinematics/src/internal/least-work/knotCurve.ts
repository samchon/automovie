import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";

/** Write the curve that has the given values and rates at its knots, at least two of them. */
export function knotCurve(
  kind: IAutoMovieStagedCurve["kind"],
  knots: readonly ICurveKnot[],
): IAutoMovieStagedCurve {
  const width: number = knots[0]!.value.length;
  const coefficients: Float64Array = new Float64Array(
    4 * width * (knots.length - 1),
  );
  for (let piece: number = 0; piece < knots.length - 1; ++piece) {
    const [from, to]: readonly [ICurveKnot, ICurveKnot] = [
      knots[piece]!,
      knots[piece + 1]!,
    ];
    for (let c: number = 0; c < width; ++c)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients,
        4 * (width * piece + c),
        to.second - from.second,
        from.value[c]!,
        from.rate[c]!,
        to.value[c]!,
        to.rate[c]!,
      );
  }
  return {
    kind,
    width: width as IAutoMovieStagedCurve["width"],
    times: Float64Array.from(knots, ({ second }: ICurveKnot): number => second),
    coefficients,
  };
}
