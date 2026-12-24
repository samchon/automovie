import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { unrollCurve } from "./unrollCurve";

const { cubicRange, cubicRate, cubicValue, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;

/** What a sum of a few products can be wrong by, as a share of its greatest member. */
const ROUNDING: number = 1e-13;

/** What a coordinate has on one side of a knot. */
type ISide = readonly [value: number, rate: number];

/**
 * Let a coordinate rest at the end of its range where its curve would pass it.
 *
 * A cubic that comes to rest at a value does not pass it as long as it has at most the
 * time `3 g / v` for the way `g` at the speed `v`. So each side of the breach gets a knot
 * within this time, at the latest where the curve goes furthest, and between both the
 * coordinate rests. Each new piece runs one way, so one pass over the pieces is enough. No
 * pose is solved, and the values and rates of the knots that were inside stay.
 *
 * A knot that lies outside itself takes the end of the range and the rate 0 first. So a curve that
 * stands outside stands at the end of its range. One that stands at the end and still moves outward
 * gets the rate 0 as well, on both sides, so the curve stays smooth. A solve that stops there leaves
 * such a rate as a remainder of its rounding, and no further solve would take it away.
 *
 * Where something reads the coordinate, a rest changes what it reads. A breach within the
 * tolerance of the coordinate is mended there too, because a solve could not tell the two
 * apart, and the movement is tested after it. A greater one is left for a solve. So is a rate that
 * would lead further than this tolerance until the next knot, since it may be one that was asked.
 *
 * A curve that comes again is looked at over all of its passes, since each may lie further on than
 * the one before. While all are inside it keeps its one pass.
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
  if (curve.repeats !== undefined && isInside(curve, least, most)) return curve;
  const { times: seconds, coefficients: before }: IAutoMovieStagedCurve = unrollCurve(curve);
  const times: number[] = [seconds[0]!];
  const coefficients: number[] = [];
  let changed: boolean = false;
  const write = (start: number, end: number, [from, fromRate]: ISide, [to, toRate]: ISide): void => {
    coefficients.push(...pieceOf(end - start, [from, fromRate], [to, toRate]));
    times.push(end);
  };
  const keep = (start: number, end: number, piece: Float64Array): void => {
    const length: number = end - start;
    const { least: low, leastAt, greatest: high, greatestAt } = cubicRange(piece, 0, 0, length);
    const [from, to]: readonly [number, number] = [cubicValue(piece, 0, 0), cubicValue(piece, 0, length)];
    const slack = (bound: number): number => slackOf(bound, low, high);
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
    const ahead: number = reach(upper ? bound - from : from - bound, upper ? fromRate : -fromRate);
    const behind: number = reach(upper ? bound - to : to - bound, upper ? -toRate : toRate);
    // An end that stands at the bound and still moves toward it leaves no time to stop.
    if ((!below && !above) || !inside || ahead <= 0 || behind <= 0 || (breach > near && isRead(start + furthest))) {
      coefficients.push(...piece);
      times.push(end);
      return;
    }
    changed = true;
    const first: number = Math.min(furthest, ahead);
    const last: number = Math.max(furthest, length - behind);
    if (first > 0) write(start, start + first, [from, fromRate], [bound, 0]);
    if (last > first) write(start + first, last < length ? start + last : end, [bound, 0], [bound, 0]);
    if (last < length) write(start + last, end, [bound, 0], [to, toRate]);
  };

  const pieces: number = seconds.length - 1;
  const sideOf = (piece: number, u: number): ISide => [cubicValue(before, 4 * piece, u), cubicRate(before, 4 * piece, u)];
  /** Both sides of a knot, at rest at the end of the range when the curve would pass it there. */
  const settle = (knot: number): readonly [left: ISide | null, right: ISide | null] => {
    const left: ISide | null = knot === 0 ? null : sideOf(knot - 1, seconds[knot]! - seconds[knot - 1]!);
    const right: ISide | null = knot === pieces ? null : sideOf(knot, 0);
    const values: readonly number[] = [left, right].flatMap((side) => (side === null ? [] : [side[0]]));
    const upper: boolean = Math.max(...values) - most > least - Math.min(...values);
    const bound: number = upper ? most : least;
    const slack: number = slackOf(bound, ...values);
    const breach: number = upper ? Math.max(...values) - bound : bound - Math.min(...values);
    if (breach < -slack || (breach <= slack && !leads(left, right, upper))) return [left, right];
    if (isRead(seconds[knot]!)) {
      const beside: number = Math.max(
        knot === 0 ? 0 : seconds[knot]! - seconds[knot - 1]!,
        knot === pieces ? 0 : seconds[knot + 1]! - seconds[knot]!,
      );
      const speed: number = Math.max(Math.abs(left?.[1] ?? 0), Math.abs(right?.[1] ?? 0));
      if (breach > near || speed * beside > near) return [left, right];
    }
    const lay = (side: ISide | null): ISide | null =>
      side !== null && (upper ? side[0] >= bound - slack : side[0] <= bound + slack) ? [bound, 0] : side;
    return [lay(left), lay(right)];
  };
  const knots: readonly (readonly [left: ISide | null, right: ISide | null])[] = Array.from({ length: pieces + 1 }, (_, knot) => settle(knot));
  for (let piece: number = 0; piece < pieces; ++piece) {
    const [start, end]: readonly [number, number] = [seconds[piece]!, seconds[piece + 1]!];
    const [from, to]: readonly [ISide, ISide] = [knots[piece]![1]!, knots[piece + 1]![0]!];
    const isSame: boolean = isEqual(from, sideOf(piece, 0)) && isEqual(to, sideOf(piece, end - start));
    changed ||= !isSame;
    keep(start, end, isSame ? before.slice(4 * piece, 4 * piece + 4) : pieceOf(end - start, from, to));
  }
  return changed
    ? { kind: curve.kind, width: curve.width, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients) }
    : curve;
}

function pieceOf(length: number, [from, fromRate]: ISide, [to, toRate]: ISide): Float64Array {
  const piece: Float64Array = new Float64Array(4);
  writeCubicPiece(piece, 0, length, from, fromRate, to, toRate);
  return piece;
}

/** Whether a coordinate at an end of its range comes from outside or goes there. */
function leads(left: ISide | null, right: ISide | null, upper: boolean): boolean {
  const sign: number = upper ? 1 : -1;
  return sign * (right?.[1] ?? 0) > 0 || sign * (left?.[1] ?? 0) < 0;
}

function isEqual(a: ISide, b: ISide): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

function slackOf(...values: readonly number[]): number {
  return ROUNDING * Math.max(...values.map(Math.abs));
}

/** Whether all passes of a curve stay within its range. From pass to pass it only shifts. */
function isInside({ times, coefficients, repeats }: IAutoMovieStagedCurve, least: number, most: number): boolean {
  const last: number = (repeats!.count - 1) * repeats!.rise[0]!;
  return Array.from(times.subarray(1), (end, piece): boolean => {
    const { least: low, greatest: high } = cubicRange(coefficients, 4 * piece, 0, end - times[piece]!);
    const [lowest, highest]: readonly [number, number] = [low + Math.min(0, last), high + Math.max(0, last)];
    return lowest >= least - slackOf(least, lowest, highest) && highest <= most + slackOf(most, lowest, highest);
  }).every((one) => one);
}
