import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import { keyedRates } from "../least-work/keyedRates";
import { GREATEST_RATE } from "./GREATEST_RATE";
import type { IKeyedKnot } from "./IKeyedKnot";
import type { ITimingPieces } from "./ITimingPieces";
import { SPEED_ROUNDING } from "./SPEED_ROUNDING";
import { forwardPieces } from "./forwardPieces";

/**
 * The course through the places of a keyed way, one cubic between each two.
 *
 * Where a stated rate would make a cubic run back, the way changes its speed sooner in
 * pieces of their own. Between two marks at one place it stands, whatever they state.
 */
export function keyedPieces(
  knots: readonly IKeyedKnot[],
): ITimingPieces {
  const rates: readonly number[] = keyedRates(
    knots.map(({ second }) => second),
    knots.map(({ at }) => at),
    // An end without a stated rate rests.
    knots.map(({ rate }, knot) => rate ?? (knot === 0 || knot === knots.length - 1 ? 0 : null)),
  );
  const times: number[] = [knots[0].second];
  const coefficients: number[] = [];
  for (let piece: number = 0; piece < knots.length - 1; ++piece) {
    const [first, last]: readonly [IKeyedKnot, IKeyedKnot] = [
      knots[piece],
      knots[piece + 1],
    ];
    const seconds: number = last.second - first.second;
    const way: number = last.at - first.at;
    const [start, end]: readonly [number, number] = [
      rates[piece],
      rates[piece + 1],
    ];
    if (
      way > 0 &&
      Math.max(start, end) * seconds > GREATEST_RATE * way * (1 +
      SPEED_ROUNDING)
    ) {
      const pieces: ITimingPieces = forwardPieces(
        { from: first.at, to: last.at, start, end },
        seconds,
      );
      for (const second of pieces.times.slice(1, -1))
        times.push(first.second + second);
      coefficients.push(...pieces.coefficients);
    } else {
      const cubic: Float64Array = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        cubic,
        0,
        seconds,
        first.at,
        way > 0 ? start : 0,
        last.at,
        way > 0 ? end : 0,
      );
      coefficients.push(...cubic);
    }
    times.push(last.second);
  }
  return { times, coefficients };
}
