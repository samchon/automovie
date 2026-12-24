import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

const { cubicRange, cubicRate, cubicValue, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;

/** What a sum of a few products can be wrong by, as a share of its greatest member. */
const ROUNDING: number = 1e-13;

/**
 * Let a coordinate rest at the end of its range where its curve would pass it.
 *
 * A cubic that comes to rest at a value does not pass it as long as it has at most the
 * time `3 g / v` for the way `g` at the speed `v`. So each side of the breach gets a knot
 * within this time, at the latest where the curve goes furthest, and between both the
 * coordinate rests. Each new piece runs one way, so one pass over the pieces is enough. No
 * pose is solved, and the values and rates of the knots that were there stay.
 *
 * A piece whose own ends lie outside is left as it is, because no rest between them mends
 * it.
 *
 * Where something reads the coordinate, a rest changes what it reads. A breach within the
 * tolerance of the coordinate is mended there too, because a solve could not tell the two
 * apart, and the movement is tested after it. A greater one is left for a solve.
 *
 * @reference F. N. Fritsch, R. E. Carlson, "Monotone Piecewise Cubic Interpolation", SIAM J. Numer. Anal. 17 (1980): the slope up to which a cubic keeps its direction.
 * @param isRead Whether something else reads the coordinate at a second.
 * @param near Tolerance of the coordinate.
 */
export function keepRange(
  curve: IAutoMovieStagedCurve,
  least: number,
  most: number,
  isRead: (second: number) => boolean,
  near: number,
): IAutoMovieStagedCurve {
  if (curve.repeats !== undefined) return curve;
  const times: number[] = [curve.times[0]!];
  const coefficients: number[] = [];
  let changed: boolean = false;
  const write = (start: number, end: number, from: number, fromRate: number, to: number, toRate: number): void => {
    const piece: Float64Array = new Float64Array(4);
    writeCubicPiece(piece, 0, end - start, from, fromRate, to, toRate);
    coefficients.push(...piece);
    times.push(end);
  };
  const keep = (start: number, end: number, piece: Float64Array): void => {
    const length: number = end - start;
    const { least: low, leastAt, greatest: high, greatestAt } = cubicRange(piece, 0, 0, length);
    const [from, to]: readonly [number, number] = [cubicValue(piece, 0, 0), cubicValue(piece, 0, length)];
    const slack = (bound: number): number => ROUNDING * Math.max(Math.abs(bound), Math.abs(low), Math.abs(high));
    const below: boolean = low < least - slack(least);
    const above: boolean = high > most + slack(most);
    const inside: boolean = Math.min(from, to) >= least - slack(least) && Math.max(from, to) <= most + slack(most);
    // Of two breaches in one piece the earlier one is mended first, and its rest is looked at again.
    const upper: boolean = above && (!below || greatestAt < leastAt);
    const furthest: number = upper ? greatestAt : leastAt;
    const bound: number = upper ? most : least;
    const breach: number = upper ? high - bound : bound - low;
    const [fromRate, toRate]: readonly [number, number] = [cubicRate(piece, 0, 0), cubicRate(piece, 0, length)];
    const reach = (room: number, speed: number): number => (speed > 0 ? (3 * room) / speed : length);
    const before: number = reach(upper ? bound - from : from - bound, upper ? fromRate : -fromRate);
    const behind: number = reach(upper ? bound - to : to - bound, upper ? -toRate : toRate);
    // An end that stands at the bound and still moves toward it leaves no time to stop.
    if ((!below && !above) || !inside || before <= 0 || behind <= 0 || (breach > near && isRead(start + furthest))) {
      coefficients.push(...piece);
      times.push(end);
      return;
    }
    changed = true;
    const first: number = Math.min(furthest, before);
    const last: number = Math.max(furthest, length - behind);
    if (first > 0) write(start, start + first, from, fromRate, bound, 0);
    if (last > first) write(start + first, last < length ? start + last : end, bound, 0, bound, 0);
    if (last < length) write(start + last, end, bound, 0, to, toRate);
  };
  for (let piece: number = 0; piece < curve.times.length - 1; ++piece)
    keep(curve.times[piece]!, curve.times[piece + 1]!, curve.coefficients.slice(4 * piece, 4 * piece + 4));
  return changed ? { ...curve, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients) } : curve;
}
