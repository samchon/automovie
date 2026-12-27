import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { IAskedDuration } from "./IAskedDuration";
import { missingTime } from "./missingTime";

/**
 * Bound the times between the keys of one number by how fast it may change.
 *
 * With more time between two keys the same piece changes slower in the same measure. So the
 * least time is the present one times the greatest rate of the piece over the limit. A piece
 * that lacks no more than the tolerance of time asks for nothing.
 *
 * @param props.curve The number, with a knot at each key.
 * @param props.begin The second at which the time of the curve is 0.
 * @param props.moments The moments that its knots can be. Of two at one second the later one
 *   in the list counts.
 * @param props.tolerance Seconds within which two times are one.
 * @param props.limit What bounds its rate.
 */
export function boundPieces(props: {
  readonly statement: number;
  readonly curve: IAutoMovieStagedCurve;
  readonly begin: number;
  readonly moments: Int32Array;
  readonly seconds: Float64Array;
  readonly limit: IAutoMovieStagingOpponentLimit;
  readonly tolerance: number;
}): readonly IAskedDuration[] {
  const { statement, curve, begin, limit, seconds, tolerance } = props;
  // Prefer the closest knot. Equal times still select the last declared
  // key, but a neighbour one tolerance away cannot hide an exact match.
  const exact = new Map<number, number>();
  for (const moment of props.moments)
    exact.set(seconds[moment]! - begin, moment);
  const knots = Array.from(curve.times, (second) => {
    const same = exact.get(second);
    if (same !== undefined) return same;
    let nearest: number | undefined;
    let distance = tolerance;
    for (const moment of props.moments) {
      const gap = Math.abs(seconds[moment]! - begin - second);
      if (gap <= distance) {
        nearest = moment;
        distance = gap;
      }
    }
    return nearest;
  });
  return knots.slice(1).flatMap((to, piece): readonly IAskedDuration[] => {
    const from: number | undefined = knots[piece];
    if (from === undefined || to === undefined || from === to) return [];
    const duration: number = curve.times[piece + 1]! - curve.times[piece]!;
    const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(
      curve.coefficients,
      4 * piece,
      0,
      duration,
      1,
    );
    const missing: number = missingTime(
      Math.max(-least, greatest),
      limit.limit.value,
      1,
      duration,
    );
    if (missing <= tolerance) return [];
    return [
      {
        statement,
        bound: {
          from,
          to,
          least: duration + missing,
          most: Infinity,
          prefers: null,
          statement: null,
          limit,
        },
      },
    ];
  });
}
