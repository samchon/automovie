import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { leastLength } from "./leastLength";

/** How often a piece is halved to show that its numbers are never all 0. */
const HALVINGS: number = 12;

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
    let cuts: readonly number[] | null = cut(own, 0, seconds, HALVINGS);
    if (cuts === null) {
      passed ??= begin;
      const [low, high] = [read(own, 0), read(own, seconds)];
      const from: readonly number[] = sizeOf(low) > NO_ATTITUDE ? low : last;
      const to: readonly number[] = sizeOf(high) > NO_ATTITUDE ? high : from;
      const side: number = from.reduce((sum, one, c) => sum + one * to[c]!, 0) < 0
        ? -1
        : 1;
      own = new Float64Array(16);
      for (const c of COMPONENTS)
        writeCubicPiece(own, 4 * c, seconds, from[c]!, 0, side * to[c]!, 0);
      sign *= side;
      cuts = cut(own, 0, seconds, HALVINGS) ?? [seconds];
    }
    let from: number = 0;
    for (const to of cuts) {
      const part: Float64Array = new Float64Array(16);
      for (const c of COMPONENTS)
        restartCubicPiece(part, 4 * c, own, 4 * c, from);
      coefficients.push(...(from === 0 ? own : part));
      times.push(to === seconds ? end : begin + to);
      from = to;
    }
    last = read(own, seconds);
  }
  if (passed === null && times.length === curve.times.length)
    return { curve, passed };
  return {
    curve: {
      kind: curve.kind,
      width: curve.width,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    },
    passed,
  };

  function read(own: Float64Array, at: number): readonly number[] {
    return COMPONENTS.map((c) => cubicValue(own, 4 * c, at));
  }

  function sizeOf(numbers: readonly number[]): number {
    return Math.sqrt(numbers.reduce((sum, one) => sum + one * one, 0));
  }

  /**
   * The ends of the parts that are shown to stay away from 0, or `null` where a part is not.
   *
   * A part of a part lies off its own straight line by as much again, and its line off the way
   * by as much. So three times the bend leaves room for every part that is asked for later.
   */
  function cut(
    own: Float64Array,
    from: number,
    to: number,
    left: number,
  ): readonly number[] | null {
    const bend: number = Math.max(
      ...[from, to].map((at) => sizeOf(COMPONENTS.map((c) => cubicAcceleration(own, 4 * c, at)))),
    );
    if (
      leastLength(read(own, from), read(own, to), (3 * (to - from) ** 2 * bend) / 8) >
      0
    )
      return [to];
    if (left === 0) return null;
    const middle: number = (from + to) / 2;
    const first: readonly number[] | null = cut(own, from, middle, left - 1);
    const second: readonly number[] | null = first &&
      cut(own, middle, to, left - 1);
    return first && second && [...first, ...second];
  }
}

/** An attitude along a way whose four numbers are never all 0. */
interface IClearTurns {
  readonly curve: IAutoMovieStagedCurve;

  /** Parameter at which the first piece begins that passed through 0, or `null` when none did. */
  readonly passed: number | null;
}
