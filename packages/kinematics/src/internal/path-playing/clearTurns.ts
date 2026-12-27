import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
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
    let own: Float64Array = curve.coefficients.slice(16 * piece, 16 * (piece + 1)).map(
      (one) => sign * one,
    );
    const split = cut(own, begin, end);
    let cuts: readonly number[];
    if (typeof split === "string") {
      if (split === "zero") passed ??= begin;
      else undecided ??= begin;
      const [low, high] = [read(own, 0), read(own, seconds)];
      const from: readonly number[] = lengthOf(low) > NO_ATTITUDE ? low : last;
      const to: readonly number[] = lengthOf(high) > NO_ATTITUDE ? high : from;
      const side: number = from.reduce((sum, one, c) => sum + one * to[c]!, 0) < 0
        ? -1
        : 1;
      own = new Float64Array(16);
      for (const c of COMPONENTS)
        writeCubicPiece(own, 4 * c, seconds, from[c]!, 0, side * to[c]!, 0);
      sign *= side;
      const replacement = cut(own, begin, end);
      cuts = typeof replacement === "string" ? [end] : replacement;
    } else cuts = split;
    let from: number = 0;
    for (const to of cuts) {
      const part: Float64Array = new Float64Array(16);
      for (const c of COMPONENTS)
        restartCubicPiece(part, 4 * c, own, 4 * c, from);
      coefficients.push(...(from === 0 ? own : part));
      times.push(to);
      from = to - begin;
    }
    last = read(own, seconds);
  }
  if (
    passed === null &&
    undecided === null &&
    times.length === curve.times.length
  )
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

  /**
   * Retain a bound for every later subinterval by subtracting three chord errors.
   * Spend the piece budget where the curve comes close to zero. An exhausted budget
   * or two adjacent parameters provide no evidence of a zero.
   */
  function cut(
    own: Float64Array,
    begin: number,
    end: number,
  ): readonly number[] | "zero" | "undecided" {
    const cuts: number[] = [];
    const open: number[] = [end];
    let low: number = begin;
    while (open.length > 0) {
      const high: number = open[open.length - 1]!;
      const from: number = low - begin;
      const to: number = high - begin;
      const first = read(own, from);
      const last = read(own, to);
      if (
        first.every((value) => value === 0) ||
        last.every((value) => value === 0)
      )
        return "zero";
      const bend: number = Math.max(
        ...[from, to].map((at) => lengthOf(COMPONENTS.map((c) => cubicAcceleration(own, 4 * c, at)))),
      );
      const width: number = to - from;
      if (leastLength(first, last, (3 * (width * width) * bend) / 8) > 0) {
        cuts.push(high);
        open.pop();
        low = high;
        continue;
      }
      const middle: number = low + (high - low) / 2;
      if (
        middle > low &&
        middle < high &&
        cuts.length + open.length < MOST_PARTS
      )
        open.push(middle);
      else return "undecided";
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
