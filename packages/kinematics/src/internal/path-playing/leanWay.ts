import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { lengthOf } from "../least-work/lengthOf";
import type { Bounds } from "./Bounds";
import type { IBalancedLean } from "./IBalancedLean";
import type { ILeanJump } from "./ILeanJump";
import type { IWaySpan } from "./IWaySpan";
import { MOST_PIECES } from "./MOST_PIECES";
import { chainBounds } from "./chainBounds";
import { curveBounds } from "./curveBounds";
import { leastLength } from "./leastLength";
import { listWaySpans } from "./listWaySpans";
import { multiplyBounds } from "./multiplyBounds";

/** Share of the greatest speed of a piece below which a way rests. */
const RESTING: number = 1e-9;

/** Share of all seconds below which a part is no longer halved. */
const SHORTEST: number = 1e-12;

/** Greatest size of a cubic that rests at 0 at one end, for a rate of 1 at the other. */
const SWING: number = 4 / 27;

const ORDER_1: readonly (0 | 1 | 2 | 3)[] = [1];
const DERIVATIVES: readonly (0 | 1 | 2 | 3)[] = [1, 2, 3];

/**
 * Write the lean at which weight and turning press straight into the support, over a progress.
 *
 * With `p` the way, `f` its direction and `l` the level direction to its left, turning takes the
 * acceleration `l · p″ s′²` to the left, and the weight keeps `g |Y × f|` across the way. The
 * lean about `f` is `-atan` of their ratio, which is to the inside of the turn.
 *
 * Each part of the seconds becomes one cubic with exact values and rates at its ends. Its error
 * is at most `h⁴ / 384` times the fourth derivative of the lean, which follows from the greatest
 * sizes of the way and the progress by the rules for products and for functions of functions. A
 * part that misses the tolerance is halved, which makes these sizes nearer to the true ones.
 *
 * Where the way itself comes to rest its direction is that of its second derivative `k`, and no
 * quotient has a bound. With `d` the parameter from there, the turning is at most
 * `|d| |k × p‴| s′² / (2 |k|)`, so near enough both the lean and its cubic are smaller than the
 * tolerance.
 *
 * Where the bend of the way jumps the lean does too, and where it only changes how fast it bends the
 * rate of the lean jumps. The curve has both sides at that second. Where the way runs along its up
 * direction no side is known, and the lean goes over from the last known one to the next.
 *
 * @param fall Acceleration of free fall.
 * @param directionOf 1 where the frame travels ahead at a parameter of the way, -1 where back.
 * @param tolerance Greatest error, degrees.
 * @returns The lean, or the number of pieces when that is more than {@link MOST_PIECES}.
 */
export function leanWay(
  way: IAutoMovieStagedCurve,
  progress: IAutoMovieStagedCurve,
  fall: number,
  directionOf: (parameter: number) => number,
  tolerance: number,
): IBalancedLean | number {
  const { cubicAcceleration, cubicRange, cubicRate, cubicValue, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const times: number[] = [progress.times[0]!];
  const coefficients: number[] = [];
  const cubic: Float64Array = new Float64Array(4);
  const all: number = progress.times.at(-1)! - times[0]!;
  // One half is for the cubics, and the other for what a jump of the rate moves when it is eased.
  const half: number = tolerance / 2;
  let error: number = 0;
  let before: IState | null = null;
  let upward: number | null = null;
  const jumps: ILeanJump[] = [];
  for (const span of listWaySpans(way, progress)) {
    const lean = prepare(span);
    const startState: IState = lean.read(span.from);
    const endState: IState = lean.read(span.to);
    if (before !== null) {
      const jump: ILeanJump = {
        second: span.from,
        value: startState.value - before.value,
        rate: startState.rate - before.rate,
      };
      if (Math.abs(jump.value) > half || Math.abs(jump.rate) > half)
        jumps.push(jump);
    }
    const open: (readonly [
      from: number,
      to: number,
      begin: IState,
      end: IState,
    ])[] = [
      [span.from, span.to, startState, endState],
    ];
    for (let part = open.pop(); part !== undefined; part = open.pop()) {
      const [from, to, begin, end] = part;
      const missed: number = lean.miss(from, to, begin, end);
      const known: boolean = missed <= half;
      const middle: number = (from + to) / 2;
      if (
        known ||
        to - from <= SHORTEST * all ||
        middle <= from ||
        middle >= to
      ) {
        // A part this short that still misses has no side, so its lean goes straight over.
        const even: number = (end.value - begin.value) / (to - from);
        writeCubicPiece(
          cubic,
          0,
          to - from,
          begin.value,
          known ? begin.rate : even,
          end.value,
          known ? end.rate : even,
        );
        coefficients.push(...cubic);
        times.push(to);
        if (known) error = Math.max(error, missed);
        else upward ??= from;
        before = known ? end : { value: end.value, rate: even, s: end.s, resting: end.resting };
        if (times.length > MOST_PIECES) return times.length;
        continue;
      }
      const mid: IState = lean.read(middle);
      open.push([middle, to, mid, end], [from, middle, begin, mid]);
    }
  }
  return {
    curve: {
      kind: "scalar",
      width: 1,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    },
    error: jumps.length === 0 ? error : error + half,
    jumps,
    strays: half,
    upward,
  };

  function prepare({ pace, piece, from: first, to: last }: IWaySpan): {
    readonly read: (second: number) => IState;
    readonly miss: (
      from: number,
      to: number,
      begin: IState,
      end: IState,
    ) => number;
  } {
    const [start, base]: readonly [number, number] = [
      progress.times[pace]!,
      way.times[piece]!,
    ];
    const at = (second: number): number => cubicValue(progress.coefficients, 4 * pace, second - start) -
      base;
    const offset = (component: number): number => 4 * (3 * piece + component);
    const slope = (s: number): readonly number[] => [0, 1, 2].map((c) =>
      cubicRate(way.coefficients, offset(c), s),
    );
    const bend = (s: number): readonly number[] => [0, 1, 2].map((c) =>
      cubicAcceleration(way.coefficients, offset(c), s),
    );
    const third: readonly number[] = [0, 1, 2].map(
      (c) => 6 * way.coefficients[offset(c) + 3]!,
    );
    const greatest: number = curveBounds(
      way,
      piece,
      [0, 1, 2],
      0,
      way.times[piece + 1]! - base,
      ORDER_1,
    )[1];
    const direction: number = directionOf(base + (at(first) + at(last)) / 2);
    const rests = (s: number): boolean => lengthOf(slope(s)) <=
      RESTING * greatest;
    const moves: boolean = greatest > 0 &&
      [1, 2, 3].some((power) => progress.coefficients[4 * pace + power] !== 0);

    return { read, miss };

    function read(second: number): IState {
      const s: number = at(second);
      if (!moves || rests(s)) return { value: 0, rate: 0, s, resting: true };
      const [p1, p2]: readonly (readonly number[])[] = [slope(s), bend(s)];
      const size: number = lengthOf(p1!);
      const level: number = p1![0]! * p1![0]! + p1![2]! * p1![2]!;
      const turning: number = p1![2]! * p2![0]! - p1![0]! * p2![2]!;
      // Straight up there is no turning, so nothing has to be balanced.
      if (level === 0) return { value: 0, rate: 0, s, resting: false };
      const pace1: number = cubicRate(
        progress.coefficients,
        4 * pace,
        second - start,
      );
      const pace2: number = cubicAcceleration(
        progress.coefficients,
        4 * pace,
        second - start,
      );
      const [sizeRate, levelRate, turningRate]: readonly number[] = [
        dot(p1!, p2!) / size,
        2 * (p1![0]! * p2![0]! + p1![2]! * p2![2]!),
        p1![2]! * third[0]! - p1![0]! * third[2]!,
      ];
      const ratio: number = (turning * size * pace1 * pace1) / (level * fall);
      const ratioRate: number = (((turningRate! * size + turning * sizeRate! -
        (turning *
        size *
        levelRate!) / level) *
        pace1 *
        pace1 *
        pace1)
        + 2 * turning * size * pace1 * pace2) / (level * fall);
      return {
        value: -direction * AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(ratio, 1)),
        rate: -direction * AutoMovieGeometryMath.degrees(ratioRate / (1 + ratio * ratio)),
        s,
        resting: false,
      };
    }

    /** Greatest distance in degrees between the lean and its cubic. */
    function miss(
      from: number,
      to: number,
      begin: IState,
      end: IState,
    ): number {
      if (!moves) return 0;
      const seconds: number = to - from;
      const range = cubicRange(
        progress.coefficients,
        4 * pace,
        from - start,
        to - start,
      );
      const [low, high]: readonly [number, number] = [
        range.least - base,
        range.greatest - base,
      ];
      const [, pace1, pace2, pace3]: Bounds = curveBounds(
        progress,
        pace,
        [0],
        from - start,
        to - start,
        DERIVATIVES,
      );
      if (begin.resting)
        return missAtRest(begin.s, high - low, pace1, seconds, end);
      if (end.resting)
        return missAtRest(end.s, high - low, pace1, seconds, begin);

      const [, whole1, whole2, whole3]: Bounds = curveBounds(
        way,
        piece,
        [0, 1, 2],
        low,
        high,
        DERIVATIVES,
      );
      const [, level1, level2, level3]: Bounds = curveBounds(
        way,
        piece,
        [0, 2],
        low,
        high,
        DERIVATIVES,
      );
      if (level2 === 0 && level3 === 0) return 0;
      const flat = (one: readonly number[]): readonly number[] => [
        one[0]!,
        one[2]!,
      ];
      const strays = (size: number): number => (size *
        (high -
        low) *
        (high -
        low)) /
        8;
      const least: number = leastLength(
        flat(slope(low)),
        flat(slope(high)),
        strays(level3),
      );
      if (least > 0) {
        const nearest: number = Math.max(
          least,
          leastLength(slope(low), slope(high), strays(whole3)),
        );
        const steps: Bounds = [0, pace1, pace2, pace3, 0];
        const speed: Bounds = [pace1, pace2, pace3, 0, 0];
        const level: Bounds = chainBounds(
          [level1, level2, level3, 0, 0],
          steps,
        );
        const going: Bounds = chainBounds(
          [whole1, whole2, whole3, 0, 0],
          steps,
        );
        const turning: Bounds = multiplyBounds(
          level,
          chainBounds([level2, level3, 0, 0, 0], steps),
        );
        const square: number = least * least;
        const inverse: Bounds = chainBounds(
          [
            1 / square,
            1 / (square * square),
            2 / AutoMovieGeometryMath.pow(square, 3),
            6 / AutoMovieGeometryMath.pow(square, 4),
            24 / AutoMovieGeometryMath.pow(square, 5),
          ],
          multiplyBounds(level, level),
        );
        const root: Bounds = chainBounds(
          [
            whole1,
            1 / (2 * nearest),
            1 / (4 * AutoMovieGeometryMath.pow(nearest, 3)),
            3 / (8 * AutoMovieGeometryMath.pow(nearest, 5)),
            15 / (16 * AutoMovieGeometryMath.pow(nearest, 7)),
          ],
          multiplyBounds(going, going),
        );
        const ratio: Bounds = [turning, root, inverse, speed].reduce(
          (product, one) => multiplyBounds(product, one),
          speed,
        );
        const scaled = ratio.map(
          (one) => one / fall,
        ) as readonly number[] as Bounds;
        // The derivative of order n of an arctangent is at most (n - 1)!.
        return AutoMovieGeometryMath.degrees(
          (AutoMovieGeometryMath.pow(seconds, 4) / 384) * chainBounds([Math.PI / 2, 1, 1, 2, 6], scaled)[4],
        );
      }
      return Infinity;
    }

    /** @param away The state at the end at which the way moves. */
    function missAtRest(
      rest: number,
      reach: number,
      pace1: number,
      seconds: number,
      away: IState,
    ): number {
      const leaving: readonly number[] = bend(rest);
      const [size, sizeThird]: readonly [number, number] = [
        lengthOf(leaving),
        lengthOf(third),
      ];
      const swing: number = Math.abs(away.value) +
        SWING * seconds * Math.abs(away.rate);
      // A way whose first two derivatives are 0 leaves along the third one and does not turn.
      if (size * (way.times[piece +
        1]! -
        base) <= RESTING * greatest)
        return swing;
      const level: number = Math.sqrt(leaving[0]! * leaving[0]! + leaving[2]! * leaving[2]!)
        - (Math.sqrt(third[0]! * third[0]! + third[2]! * third[2]!) *
          reach) / 2;
      if (level <= 0) return Infinity;
      const across: number = Math.abs(leaving[2]! * third[0]! - leaving[0]! * third[2]!) /
        level;
      const weight: number = (fall * level) / (size + (sizeThird * reach) / 2);
      return AutoMovieGeometryMath.degrees((reach * across * pace1 * pace1) / (2 * weight)) +
        swing;
    }
  }

  function dot(a: readonly number[], b: readonly number[]): number {
    return a.reduce((sum, one, axis) => sum + one * b[axis]!, 0);
  }
}

/** One second of the lean. */
interface IState {
  readonly value: number;
  readonly rate: number;
  readonly s: number;
  readonly resting: boolean;
}
