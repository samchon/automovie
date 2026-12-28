import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { lengthOf } from "../least-work/lengthOf";
import { leastLength } from "./leastLength";

/** Maximum parts per source cubic, the same budget as twelve full levels of bisection. */
const MOST_PARTS: number = 4096;

/** Length of the four numbers below which they show no attitude. */
const NO_ATTITUDE: number = 1e-9;

const COMPONENTS: readonly number[] = [0, 1, 2, 3];

/**
 * Cut an attitude so finely that a bound shows for each piece that its four numbers stay away
 * from 0, where they are no attitude.
 *
 * The cuts change no value. A piece that does pass through 0 is replaced by the straight way of
 * the four numbers from the attitude at its begin to that at its end, on the side on which both
 * are nearer, at rest at both ends. Two attitudes on the nearer side are never opposite, so that
 * way stays away from 0. What follows has the sign that goes on from there.
 */
export function clearTurns(curve: IAutoMovieStagedCurve): IClearTurns {
  const { cubicAcceleration, cubicValue, restartCubicPiece, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const times: number[] = [curve.times[0]!];
  const coefficients: number[] = [];
  let sign: number = 1;
  let passed: number | null = null;
  let undecided: number | null = null;
  let last: readonly number[] = [0, 0, 0, 1];
  for (let piece: number = 0; piece < curve.times.length - 1; ++piece) {
    const [begin, end]: readonly [number, number] = [
      curve.times[piece]!,
      curve.times[piece + 1]!,
    ];
    const seconds: number = end - begin;
    const source = curve.coefficients.subarray(16 * piece, 16 * (piece + 1));
    let own: Float64Array = sign === 1 ? source : source.map((one) => -one);
    const low = read(own, 0);
    let high = read(own, seconds);
    const split = cut(own, begin, end, low, high);
    let cuts: readonly number[];
    if (typeof split === "string") {
      if (split === "zero") passed ??= begin;
      else undecided ??= begin;
      const from: readonly number[] = lengthOf(low) > NO_ATTITUDE ? low : last;
      const to: readonly number[] = lengthOf(high) > NO_ATTITUDE ? high : from;
      const side: number = from.reduce((sum, one, c) => sum + one * to[c]!, 0) < 0
        ? -1
        : 1;
      own = new Float64Array(16);
      for (const c of COMPONENTS)
        writeCubicPiece(own, 4 * c, seconds, from[c]!, 0, side * to[c]!, 0);
      sign *= side;
      high = read(own, seconds);
      const replacement = cut(own, begin, end, read(own, 0), high);
      cuts = typeof replacement === "string" ? [end] : replacement;
    } else cuts = split;
    last = high;
    if (coefficients.length === 0) {
      if (cuts.length === 1 && typeof split !== "string") continue;
      for (let i = 0; i < piece; ++i) {
        times.push(curve.times[i + 1]!);
        coefficients.push(...curve.coefficients.subarray(16 * i, 16 * (i + 1)));
      }
    }
    let from: number = 0;
    for (const to of cuts) {
      if (from === 0) coefficients.push(...own);
      else {
        const part = new Float64Array(16);
        for (const c of COMPONENTS)
          restartCubicPiece(part, 4 * c, own, 4 * c, from);
        coefficients.push(...part);
      }
      times.push(to);
      from = to - begin;
    }
  }
  if (coefficients.length === 0)
    return { curve, passed, undecided };
  return {
    curve: {
      kind: curve.kind,
      width: curve.width,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    },
    passed,
    undecided,
  };

  function read(own: Float64Array, at: number): readonly number[] {
    return COMPONENTS.map((c) => cubicValue(own, 4 * c, at));
  }

  function bendAt(own: Float64Array, at: number): number {
    const b0: number = cubicAcceleration(own, 0, at);
    const b1: number = cubicAcceleration(own, 4, at);
    const b2: number = cubicAcceleration(own, 8, at);
    const b3: number = cubicAcceleration(own, 12, at);
    return AutoMovieGeometryMath.hypot(b0, b1, b2, b3);
  }

  function isZero(values: readonly number[]): boolean {
    return values[0] === 0 && values[1] === 0 && values[2] === 0 && values[3] === 0;
  }

  /**
   * Retain a bound for every later subinterval by subtracting three chord errors.
   * Spend the piece budget where the curve comes close to zero. An exhausted budget
   * or two adjacent parameters provide no evidence of a zero.
   */
  function cut(
    own: Float64Array,
    begin: number,
    end: number,
    initial: readonly number[],
    endValue: readonly number[],
  ): readonly number[] | "zero" | "undecided" {
    let low: number = begin;
    let first: readonly number[] = initial;
    if (isZero(first)) return "zero";
    let lowBend: number = bendAt(own, 0);
    if (isZero(endValue)) return "zero";
    const cuts: number[] = [];
    const open: {
      readonly high: number;
      readonly value: readonly number[];
      readonly bend: number;
    }[] = [{ high: end, value: endValue, bend: bendAt(own, end - begin) }];
    while (open.length > 0) {
      const top = open[open.length - 1]!;
      const { high, value: last, bend: highBend } = top;
      const width: number = high - low;
      const bend: number = lowBend >= highBend ? lowBend : highBend;
      if (leastLength(first, last, (bend * width * width) * (3 / 8)) > 0) {
        cuts.push(high);
        open.pop();
        low = high;
        first = last;
        lowBend = highBend;
        continue;
      }
      const middle: number = low + (high - low) / 2;
      if (
        middle > low &&
        middle < high &&
        cuts.length + open.length < MOST_PARTS
      ) {
        const midAt: number = middle - begin;
        const midValue: readonly number[] = read(own, midAt);
        if (isZero(midValue)) return "zero";
        open.push({ high: middle, value: midValue, bend: bendAt(own, midAt) });
      } else return "undecided";
    }
    return cuts;
  }
}

/** An attitude along a way whose four numbers are never all 0. */
interface IClearTurns {
  readonly curve: IAutoMovieStagedCurve;

  /** Parameter at which the first piece begins that passed through 0, or `null` when none did. */
  readonly passed: number | null;

  /** Begin of the first piece whose length could not be bounded away from zero. */
  readonly undecided: number | null;
}
