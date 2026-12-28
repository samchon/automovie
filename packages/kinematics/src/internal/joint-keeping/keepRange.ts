import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { unrollCurve } from "../staged-motion/unrollCurve";

const { cubicRange, cubicRate, cubicValue, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;

/**
 * Let a coordinate rest at the end of its range where its curve would pass it.
 *
 * A curve that passes its range by no more than `slack` is within it, for the solve and for the
 * check alike. So it stays as it is, bit for bit.
 *
 * A cubic that comes to rest at a value does not pass it as long as it has at most the
 * time `3 g / v` for the way `g` at the speed `v`. So each side of the breach gets a knot
 * within this time, at the latest where the curve goes furthest, and between both the
 * coordinate rests. If the cubic crosses both bounds it travels between the two stops.
 * Each new piece runs one way, so one pass over the pieces is enough. No
 * pose is solved, and the values and rates of the knots that were inside stay.
 *
 * A knot that lies outside itself takes the end of the range and the rate 0 first. So a curve that
 * stands outside stands at the end of its range. A knot that stands at the end within `slack` and
 * leads on to a breach has no way left to stop, so it gets the rate 0 on both sides.
 *
 * Where something reads the coordinate, a rest changes what it reads. A breach there is left for a
 * solve.
 *
 * A curve that comes again is looked at over all of its passes, since each may lie further on than
 * the one before. While all are inside it keeps its one pass.
 *
 * @reference F. N. Fritsch, R. E. Carlson, "Monotone Piecewise Cubic Interpolation", SIAM J. Numer. Anal. 17 (1980): the slope up to which a cubic keeps its direction.
 * @param isRead Whether something else reads the coordinate at a second.
 * @param slack Way past the end of the range that counts as none.
 */
export function keepRange(
  curve: IAutoMovieStagedCurve,
  least: number,
  most: number,
  isRead: (second: number) => boolean,
  slack: number,
): IAutoMovieStagedCurve {
  if (isInside(curve, least - slack, most + slack)) return curve;
  const { times: seconds, coefficients: before, terminal }: IAutoMovieStagedCurve = unrollCurve(
    curve,
  );
  const times: number[] = [seconds[0]!];
  const coefficients: number[] = [];
  let changed: boolean = false;
  const write = (start: number, end: number, from: ISide, to: ISide): void => {
    coefficients.push(...pieceOf(end - start, from, to));
    times.push(end);
  };
  const keep = (
    start: number,
    end: number,
    piece: Float64Array,
    [from, fromRate]: ISide,
    [to, toRate]: ISide,
  ): void => {
    const length: number = end - start;
    const { least: low, leastAt, greatest: high, greatestAt } = cubicRange(
      piece,
      0,
      0,
      length,
    );
    const below: boolean = low < least - slack;
    const above: boolean = high > most + slack;
    const inside: boolean = Math.min(from, to) >= least - slack &&
      Math.max(from, to) <= most + slack;
    // A cubic has at most two interior extrema. Keep their order when both cross a stop.
    const upper: boolean = above && (!below || greatestAt < leastAt);
    const endsUpper: boolean = above && (!below || greatestAt > leastAt);
    const furthest: number = upper ? greatestAt : leastAt;
    const final: number = endsUpper ? greatestAt : leastAt;
    const bound: number = upper ? most : least;
    const lastBound: number = endsUpper ? most : least;
    // Use the settled rates. Evaluating the rebuilt cubic at its end can turn an exact
    // stop into a tiny outward rate, leaving no apparent time to brake.
    const reach = (room: number, speed: number): number => (speed > 0
      ? (3 * room) / speed
      : length);
    const ahead: number = reach(
      upper ? bound - from : from - bound,
      upper ? fromRate : -fromRate,
    );
    const behind: number = reach(
      endsUpper ? lastBound - to : to - lastBound,
      endsUpper ? -toRate : toRate,
    );
    // An end that stands at the bound (or within sub-ULP rounding of it) and still moves
    // toward it leaves no representable time to stop without introducing a rate jump.
    const hasRoom: boolean =
      ahead > 0 &&
      behind > 0 &&
      start + ahead > start &&
      start + (length - behind) < end;
    if (
      (!below &&
      !above) ||
      !inside ||
      !hasRoom ||
      isRead(start + furthest) ||
      (final !== furthest && isRead(start + final))
    ) {
      coefficients.push(...piece);
      times.push(end);
      return;
    }
    changed = true;
    const first: number = Math.min(furthest, ahead);
    const last: number = Math.max(final, length - behind);
    // Clamp sub-ULP offsets to [start, end] so binary64 rounding of `start + first` or
    // `start + last` onto an endpoint never emits a zero-length piece or duplicate knot.
    const tFirst: number = first > 0
      ? Math.min(end, Math.max(start, start + first))
      : start;
    const tLast: number = last < length
      ? Math.min(end, Math.max(tFirst, start + last))
      : end;
    if (tFirst > start) write(start, tFirst, [from, fromRate], [bound, 0]);
    if (tLast > tFirst) write(tFirst, tLast, [bound, 0], [lastBound, 0]);
    if (end > tLast) write(tLast, end, [lastBound, 0], [to, toRate]);
  };

  const pieces: number = seconds.length - 1;
  const sideOf = (piece: number, u: number): ISide => [
    cubicValue(before, 4 * piece, u),
    cubicRate(before, 4 * piece, u),
  ];
  /** Whether a piece that a knot borders on passes one end of the range. */
  const passes = (piece: number, upper: boolean): boolean => {
    if (piece < 0 || piece >= pieces) return false;
    const { least: low, greatest: high } = cubicRange(
      before,
      4 * piece,
      0,
      seconds[piece + 1]! - seconds[piece]!,
    );
    return upper ? high > most + slack : low < least - slack;
  };
  /** Both sides of a knot, at rest at the end of the range when the curve would pass it there. */
  const settle = (
    knot: number,
  ): readonly [left: ISide | null, right: ISide | null] => {
    const left: ISide | null = knot === 0
      ? null
      : sideOf(knot - 1, seconds[knot]! - seconds[knot - 1]!);
    const right: ISide | null = knot === pieces ? null : sideOf(knot, 0);
    const values: readonly number[] = [left, right].flatMap(
      (side) => (side === null ? [] : [side[0]]),
    );
    const upper: boolean = Math.max(...values) - most >
      least - Math.min(...values);
    const breach: number = upper
      ? Math.max(...values) - most
      : least - Math.min(...values);
    const isStopped: boolean =
      breach > slack ||
        (breach >= -slack &&
        leads(left, right, upper) &&
        (passes(knot - 1, upper) ||
        passes(knot, upper)));
    if (!isStopped || isRead(seconds[knot]!)) return [left, right];
    // A side inside the range keeps its value, so no piece beside it goes further than before.
    const lay = (side: ISide | null): ISide | null => {
      if (side === null) return null;
      if (upper)
        return side[0] >= most - slack ? [Math.min(side[0], most), 0] : side;
      return side[0] <= least + slack ? [Math.max(side[0], least), 0] : side;
    };
    return [lay(left), lay(right)];
  };
  const knots: readonly (readonly [left: ISide | null, right: ISide | null])[] = Array.from(
    { length: pieces + 1 },
    (_, knot) => settle(knot),
  );
  for (let piece: number = 0; piece < pieces; ++piece) {
    const [start, end]: readonly [number, number] = [
      seconds[piece]!,
      seconds[piece + 1]!,
    ];
    const [from, to]: readonly [ISide, ISide] = [
      knots[piece]![1]!,
      knots[piece + 1]![0]!,
    ];
    const isSame: boolean = isEqual(from, sideOf(piece, 0)) &&
      isEqual(to, sideOf(piece, end - start));
    changed ||= !isSame;
    keep(
      start,
      end,
      isSame
        ? before.slice(4 * piece, 4 * piece + 4)
        : pieceOf(end - start, from, to),
      from,
      to,
    );
  }
  let held = terminal;
  if (terminal) {
    const value = terminal[0]!;
    if ((value < least - slack || value > most + slack) && !isRead(seconds.at(-1)!)) {
      held = Float64Array.of(Math.max(least, Math.min(most, value)));
      changed = true;
    }
  }
  return changed
    ? {
        kind: curve.kind,
        width: curve.width,
        times: Float64Array.from(times),
        coefficients: Float64Array.from(coefficients),
        ...(held && { terminal: held }),
      }
    : curve;
}

/** What a coordinate has on one side of a knot. */
type ISide = readonly [value: number, rate: number];

function pieceOf(
  length: number,
  [from, fromRate]: ISide,
  [to, toRate]: ISide,
): Float64Array {
  const piece: Float64Array = new Float64Array(4);
  writeCubicPiece(piece, 0, length, from, fromRate, to, toRate);
  return piece;
}

/** Whether a coordinate at an end of its range comes from outside or goes there. */
function leads(
  left: ISide | null,
  right: ISide | null,
  upper: boolean,
): boolean {
  const sign: number = upper ? 1 : -1;
  return sign * (right?.[1] ?? 0) > 0 || sign * (left?.[1] ?? 0) < 0;
}

function isEqual(a: ISide, b: ISide): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

/**
 * Whether a curve stays between two values in all of its passes. From pass to pass it only shifts.
 *
 * A cubic lies between its four control values, and most pieces need no more than that.
 */
function isInside(
  { times, coefficients, repeats, terminal }: IAutoMovieStagedCurve,
  least: number,
  most: number,
): boolean {
  const last: number = repeats === undefined
    ? 0
    : (repeats.count - 1) * repeats.rise[0]!;
  if (terminal && (terminal[0]! + last < least || terminal[0]! + last > most)) return false;
  const [low, high]: readonly [number, number] = [
    least - Math.min(0, last),
    most - Math.max(0, last),
  ];
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const length: number = times[piece + 1]! - times[piece]!;
    const from: number = coefficients[4 * piece]!;
    const third: number = (coefficients[4 * piece + 1]! * length) / 3;
    const square: number = coefficients[4 * piece + 2]! * length * length;
    const second: number = from + third;
    const next: number = second + third + square / 3;
    const to: number = from +
      3 * third +
      square +
      coefficients[4 * piece +
      3]! * length * length * length;
    if (
      Math.min(from, second, next, to) >= low &&
      Math.max(from, second, next, to) <= high
    )
      continue;
    const range: ReturnType<typeof cubicRange> = cubicRange(
      coefficients,
      4 * piece,
      0,
      length,
    );
    if (range.least < low || range.greatest > high) return false;
  }
  return true;
}
