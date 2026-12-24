import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { IKeyedKnot } from "./IKeyedKnot";
import type { ITimingPieces } from "./ITimingPieces";
import { keyedRates } from "./keyedRates";

/** The course through the places of a keyed way, one cubic between each two. */
export function keyedPieces(knots: readonly IKeyedKnot[]): Pick<ITimingPieces, "times" | "coefficients"> {
  const rates: readonly number[] = keyedRates(knots);
  const coefficients: Float64Array = new Float64Array(4 * (knots.length - 1));
  for (let piece: number = 0; piece < knots.length - 1; ++piece) {
    const [first, last]: readonly [IKeyedKnot, IKeyedKnot] = [knots[piece], knots[piece + 1]];
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      coefficients, 4 * piece, last.second - first.second, first.at, rates[piece], last.at, rates[piece + 1],
    );
  }
  return { times: knots.map(({ second }: IKeyedKnot): number => second), coefficients: [...coefficients] };
}
