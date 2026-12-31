import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { Bounds } from "../path-playing/Bounds";
import type { ICurveState } from "./ICurveState";
import type { IExactCurve } from "./IExactCurve";
import type { IWayPart } from "./IWayPart";
import { fitSpline } from "./fitSpline";

/** Most knots of one stretch, so that a curve without a bound ends the halving. */
const MOST_KNOTS = 4096;

/** Greatest size of a cubic that rests at 0 at one end, for a rate of 1 at the other. */
const SWING = 4 / 27;

/**
 * Join exact values by a spline whose second derivative does not jump, within a proven distance.
 *
 * On a piece of the length `h` the spline is the cubic of its own values and rates at both ends. The
 * cubic of the exact values and rates there misses the curve by at most `h⁴ M / 384`, with `M` the
 * greatest fourth derivative. Where the rates of the spline differ from the exact ones by `d0` and
 * `d1`, both cubics lie at most `4 h (d0 + d1) / 27` apart. An interval is halved while this sum is
 * above what is allowed. Nothing is concluded from places between the knots.
 *
 * @param knots Parameters in rising order, with every one at which a derivative of the curve jumps.
 * @param ends What the spline does at its ends: whether it rests there against the rate of the
 *   curve, and the second derivative at its begin, or `null` when it is not asked.
 * @param turning For the four numbers of an attitude, which mean the same with the other sign: those
 *   from which the stretch goes on, or `null`. Absent for any other curve.
 * @param allowed Greatest distance of the spline from the curve.
 * @param work Charged an attempt for each spline, and each read and bound of the curve before it.
 * @returns The spline, a bound of its distance, and whether every interval that misses could still
 *   be halved.
 *
 * @reference [R. L. Burden and J. D. Faires, Numerical Analysis (Brooks/Cole, 9th ed., 2011), Ch. 3.4]: the error of the cubic of exact values and rates.
 */
export function fitExact(
  exact: IExactCurve,
  knots: readonly number[],
  ends: { readonly rests: readonly [begin: boolean, end: boolean]; readonly bend: readonly number[] | null },
  turning: { readonly former: readonly number[] | null } | undefined,
  allowed: number,
  work?: IAutoMovieWorkObserver,
): { readonly part: IWayPart; readonly missed: number; readonly divisible: boolean } {
  const { cubicRate, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const [before, after]: readonly Map<number, ICurveState>[] = [new Map(), new Map()];
  /** The curve at a parameter on the side of an interval, read once. */
  const read = (at: number, other: number): ICurveState => {
    const side: Map<number, ICurveState> = other > at ? after! : before!;
    const known: ICurveState | undefined = side.get(at);
    if (known) return known;
    work?.debit("operations");
    const state: ICurveState = exact.read(at, at + (other - at) / 2);
    side.set(at, state);
    return state;
  };
  const sizes: Map<number, { readonly to: number; readonly bounds: Bounds | null }> = new Map();
  const boundsOf = (from: number, to: number): Bounds | null => {
    const known = sizes.get(from);
    if (known?.to === to) return known.bounds;
    work?.debit("operations");
    const bounds: Bounds | null = exact.bounds(from, to);
    sizes.set(from, { to, bounds });
    return bounds;
  };
  let spots: readonly number[] = knots;
  let kept: ReturnType<typeof fitExact> | null = null;
  for (;;) {
    work?.debit("attempts");
    const last: number = spots.length - 1;
    let former: readonly number[] | null = turning?.former ?? null;
    const part: IWayPart = fitSpline(spots.map((at, index) => {
      const { value, rate } = read(at, spots[index === last ? index - 1 : index + 1]!);
      const sign: number = turning && former !== null && dot(former, value) < 0 ? -1 : 1;
      former = value.map((one) => sign * one);
      const end: 0 | 1 | null = index === 0 ? 0 : index === last ? 1 : null;
      return {
        at,
        value: former,
        slope: end === null
          ? null
          : rate.map((one) => (ends.rests[end] ? 0 : sign * one)),
        bend: end === 0 ? ends.bend : null,
        hard: false,
      };
    }), undefined, work);
    // Knots this near to each other have no spline, so the one before them is kept.
    if (part.unresolved) return kept ?? { part, missed: Infinity, divisible: false };
    work?.debit("operations", part.coefficients.length);
    const release = work?.reserve(part.coefficients.length * Float64Array.BYTES_PER_ELEMENT);
    let judged: ReturnType<typeof judge>;
    try {
      judged = judge(part, Float64Array.from(part.coefficients), spots);
    } finally {
      release?.();
    }
    const { added, missed, divisible } = judged;
    if (added.length === 0 || spots.length + added.length > MOST_KNOTS)
      return { part, missed, divisible };
    kept = { part, missed, divisible: false };
    spots = [...spots, ...added].sort((a, b) => a - b);
  }

  /** How far a spline is from the curve, and the middles of the intervals that miss. */
  function judge(
    part: IWayPart,
    cubics: Float64Array,
    spots: readonly number[],
  ): { readonly added: readonly number[]; readonly missed: number; readonly divisible: boolean } {
    const added: number[] = [];
    let missed: number = 0;
    let divisible: boolean = true;
    let piece: number = 0;
    for (let index: number = 1; index < spots.length; ++index) {
      const [from, to]: readonly [number, number] = [spots[index - 1]!, spots[index]!];
      const bounds: Bounds | null = boundsOf(from, to);
      let worst: number = 0;
      // A bend that is asked at the begin gives the first interval two pieces.
      for (; piece < part.times.length - 1 && part.times[piece + 1]! <= to; ++piece)
        worst = Math.max(worst, bounds === null ? Infinity : miss(piece, to - from, bounds));
      missed = Math.max(missed, worst);
      if (worst <= allowed) continue;
      const middle: number = from + (to - from) / 2;
      if (from < middle && middle < to) added.push(middle);
      else divisible = false;
    }
    return { added, missed, divisible };

    /** The proven distance on one piece of the spline, which lies in an interval of the length `width`. */
    function miss(piece: number, width: number, bounds: Bounds): number {
      const [from, to]: readonly [number, number] = [part.times[piece]!, part.times[piece + 1]!];
      const length: number = to - from;
      const share: number = length / width;
      // Up to a quarter of the circle both ends have the sign of one unbroken turn.
      if (turning && share * bounds[1] >= Math.PI / 2) return Infinity;
      const begin = differ(piece, read(from, to), 0);
      const end = differ(piece, read(to, from), length);
      return Math.max(begin.value, end.value) +
        SWING * length * (begin.rate + end.rate) +
        (share * share * share * share * bounds[4]) / 384;
    }

    /** How far the spline and its rate are from the curve at one end of a piece. */
    function differ(
      piece: number,
      { value, rate }: ICurveState,
      seconds: number,
    ): { readonly value: number; readonly rate: number } {
      const offset: number = 4 * value.length * piece;
      const own: readonly number[] = value.map((_, c) => cubicValue(cubics, offset + 4 * c, seconds));
      const sign: number = turning && dot(own, value) < 0 ? -1 : 1;
      return {
        value: apart(own, value, sign),
        rate: apart(rate.map((_, c) => cubicRate(cubics, offset + 4 * c, seconds)), rate, sign),
      };
    }
  }
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, one, c) => sum + one * b[c]!, 0);
}

function apart(a: readonly number[], b: readonly number[], sign: number): number {
  return Math.sqrt(a.reduce((sum, one, c) => {
    const difference: number = one - sign * b[c]!;
    return sum + difference * difference;
  }, 0));
}
