import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { Bounds } from "./Bounds";
import type { IWayTurn } from "./IWayTurn";
import { MOST_PIECES } from "./MOST_PIECES";
import { chainBounds } from "./chainBounds";
import { curveBounds } from "./curveBounds";
import { fitLongCubic } from "./fitLongCubic";
import { leastLength } from "./leastLength";
import { listWaySpans } from "./listWaySpans";
import { multiplyBounds } from "./multiplyBounds";
import { terminalOfWay } from "./terminalOfWay";

/** A unit quaternion, or one of a frame that is not brought to unit length, with its rate. */
interface ITurning {
  readonly value: IAutoMovieQuaternion;
  readonly rate: IAutoMovieQuaternion;
}

/** What one factor of the attitude is in one stretch of time. */
interface IFactor {
  readonly read: (second: number) => ITurning;
  readonly bound: (from: number, to: number) => Bounds;
}

/** A factor of which only the direction of its four numbers counts. */
interface IHeld extends IFactor {
  /** Least length of its four numbers in the stretch. */
  readonly least: number;
}

const COMPONENTS: readonly number[] = [0, 1, 2, 3];
const DERIVATIVES: readonly (0 | 1 | 2 | 3)[] = [1, 2, 3];
const ORDER_2: readonly (0 | 1 | 2 | 3)[] = [2];

/**
 * Write an attitude along a way over a progress, turned about its own axes over time, as cubics
 * of the seconds with exact values and rates at their ends.
 *
 * The attitude is a product of quaternions: that which keeps the frame on its support, that of
 * the way, then one for each turn in their order. The size of a product is the product of the sizes, so the rule of Leibniz bounds its
 * fourth derivative by those of the factors, and the number of even parts between two knots
 * follows from it before the first one is written.
 *
 * @param support A turn about the axes in which the way is stated, over the seconds of the
 *   progress, or `null` for none.
 * @param turns Their curves cover the seconds of the progress.
 * @param tolerance Greatest error, as the sine of half of its angle.
 * @returns The curve and its greatest error, or the number of pieces when that is more than
 *   {@link MOST_PIECES}.
 */
export function turnWay(
  attitude: IAutoMovieStagedCurve,
  support: IAutoMovieStagedCurve | null,
  turns: readonly IWayTurn[],
  progress: IAutoMovieStagedCurve,
  begin: number,
  tolerance: number,
): { readonly curve: IAutoMovieStagedCurve; readonly error: number } | number {
  const { cubicRange, cubicRate, cubicValue, locateCurvePiece, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const Q = AutoMovieGeometryQuaternion;
  const times: number[] = [];
  const coefficients: number[] = [];
  let error: number = 0;
  let end: number = begin;
  const clocks: IAutoMovieStagedCurve[] = turns.map(
    ({ angle }: IWayTurn): IAutoMovieStagedCurve => angle,
  );
  if (support) clocks.push(support);
  const next: number[] = clocks.map((): number => 0);
  for (
    const { pace, piece, from: first, to: last } of
    listWaySpans(attitude, progress)
  ) {
    // Spans arrive in time order. Each auxiliary knot belongs to at most one open span.
    const cuts: Set<number> = new Set([first, last]);
    for (let i: number = 0; i < clocks.length; ++i) {
      const seconds: Float64Array = clocks[i]!.times;
      let knot: number = next[i]!;
      while (knot < seconds.length && seconds[knot]! < last) {
        if (seconds[knot]! > first) cuts.add(seconds[knot]!);
        ++knot;
      }
      next[i] = knot;
    }
    const knots: number[] = [...cuts].sort(
      (a: number, b: number): number => a - b,
    );
    for (let index: number = 0; index < knots.length - 1; ++index) {
      const [from, to]: readonly [number, number] = [
        knots[index]!,
        knots[index + 1]!,
      ];
      const held: IHeld | null = support && hold(support, from, to);
      const factors: readonly IFactor[] = [
        ...(held ? [held] : []),
        along(pace, piece),
        ...turns.map((turn: IWayTurn): IFactor => about(turn, from)),
      ];
      const bound: Bounds = factors.map((one) => one.bound(from, to)).reduce(
        multiplyBounds,
      );
      // All factors differentiate with respect to this same unit span.
      const most: number = bound[4] / 384;
      const least: number = leastFrame(pace, piece, from, to) *
        (held ? held.least : 1);
      const required: number = least <= 0
        ? Infinity
        : Math.max(1, Math.ceil(Math.sqrt(Math.sqrt(most / least / tolerance))));
      const count = required >= 1 ? required : Infinity;
      if (count + times.length > MOST_PIECES) return count + times.length;
      const interpolation = most / least / AutoMovieGeometryMath.pow(count, 4);
      let before: ITurning = product(factors, from);
      for (let part: number = 0; part < count; ++part) {
        const [low, high]: readonly [number, number] = [
          from + ((to - from) * part) / count,
          part === count - 1 ? to : from + ((to - from) * (part + 1)) / count,
        ];
        if (low >= high) return Infinity;
        const after: ITurning = product(factors, high);
        const drift = Math.max(
          Math.abs(begin + low - begin - low),
          Math.abs(begin + high - begin - high),
        );
        const loss = interpolation + ((drift / (to - from)) * bound[1]) / least;
        if (loss <= tolerance) error = Math.max(error, loss);
        else return Infinity;
        if (begin + high <= begin + low) {
          before = after;
          continue;
        }
        end = begin + high;
        const out: Float64Array = new Float64Array(16);
        const [a, b]: readonly [ReturnType<typeof listed>, ReturnType<typeof listed>] = [
          listed(before),
          listed(after),
        ];
        const h = high - low;
        if (h > 1 && 1 / h / h / h < Number.MIN_VALUE / Number.EPSILON) {
          for (const c of COMPONENTS)
            writeCubicPiece(out, 4 * c, 1, a.value[c]!, a.rate[c]! * h, b.value[c]!, b.rate[c]! * h);
          const actual = fitLongCubic(out, begin + low, h,
            (tolerance - loss) * least, times, coefficients);
          if (loss + actual / least <= tolerance) {
            error = Math.max(error, loss + actual / least);
            before = after;
            continue;
          }
          return Infinity;
        }
        times.push(begin + low);
        for (const c of COMPONENTS)
          writeCubicPiece(out, 4 * c, h, a.value[c]!, a.rate[c]!, b.value[c]!, b.rate[c]!);
        // Converting the turn to seconds can overflow on a short clock.
        if (out.some(AutoMovieGeometryMath.overflowsBinary64)) return Infinity;
        coefficients.push(...out);
        before = after;
      }
    }
  }
  if (!times.length) return Infinity;
  times.push(end);
  const terminal = finish();
  return {
    curve: {
      kind: "attitude",
      width: 4,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
      ...(terminal && { terminal }),
    },
    error,
  };

  function along(pace: number, piece: number): IFactor {
    const [start, base]: readonly [number, number] = [
      progress.times[pace]!,
      attitude.times[piece]!,
    ];
    const pack = (read: (c: number) => number): IAutoMovieQuaternion => ({
      x: read(0),
      y: read(1),
      z: read(2),
      w: read(3),
    });
    return {
      read: (second) => {
        const s: number = cubicValue(progress.coefficients, 4 * pace, second - start) - base;
        const speed: number = cubicRate(
          progress.coefficients,
          4 * pace,
          second - start,
        );
        return {
          value: pack((c) =>
            cubicValue(attitude.coefficients, 4 * (4 * piece + c), s),
          ),
          rate: pack(
            (c) => speed * cubicRate(attitude.coefficients, 4 * (4 * piece + c), s),
          ),
        };
      },
      bound: (from, to) => {
        const range = cubicRange(
          progress.coefficients,
          4 * pace,
          from - start,
          to - start,
        );
        return chainBounds(
          curveBounds(
            attitude,
            piece,
            COMPONENTS,
            range.least - base,
            range.greatest - base,
          ),
          onSpan(curveBounds(progress, pace, [0], from - start, to - start, DERIVATIVES), to - from),
        );
      },
    };
  }

  /** One piece of a turn that is written as four numbers over the seconds. */
  function hold(curve: IAutoMovieStagedCurve, from: number, to: number): IHeld {
    const { piece }: ReturnType<typeof locateCurvePiece> = locateCurvePiece(
      curve.times,
      from,
      "right",
    );
    const start: number = curve.times[piece]!;
    const pack = (
      read: (values: Float64Array, offset: number, at: number) => number,
      second: number,
    ): IAutoMovieQuaternion => {
      const [x, y, z, w]: readonly number[] = COMPONENTS.map((c) =>
        read(curve.coefficients, 4 * (4 * piece + c), second - start),
      );
      return { x: x!, y: y!, z: z!, w: w! };
    };
    const read = (second: number): ITurning => ({
      value: pack(cubicValue, second),
      rate: pack(cubicRate, second),
    });
    const whole: Bounds = curveBounds(
      curve,
      piece,
      COMPONENTS,
      from - start,
      to - start,
    );
    const bound = (first: number, last: number): Bounds =>
      onSpan(first === from && last === to
        ? whole
        : curveBounds(curve, piece, COMPONENTS, first - start, last - start), last - first);
    const [begin, end] = [listed(read(from)), listed(read(to))];
    return {
      read,
      bound,
      least: leastLength(
        begin.value,
        end.value,
        whole[2] * (to - from) * (to - from) / 8,
      ),
    };
  }

  /** Half of an angle turns a unit quaternion by itself, so its sizes are those of a unit circle. */
  function about({ axis, angle }: IWayTurn, from: number): IFactor {
    const { piece }: ReturnType<typeof locateCurvePiece> = locateCurvePiece(
      angle.times,
      from,
      "right",
    );
    const start: number = angle.times[piece]!;
    const half: number = AutoMovieGeometryMath.radians(1) / 2;
    return {
      read: (second) => {
        const turned: number = half * cubicValue(angle.coefficients, 4 * piece, second - start);
        const speed: number = half * cubicRate(angle.coefficients, 4 * piece, second - start);
        const [sine, cosine]: readonly [number, number] = [
          AutoMovieGeometryMath.sin(turned),
          AutoMovieGeometryMath.cos(turned),
        ];
        const pack = (across: number, w: number): IAutoMovieQuaternion => ({
          x: axis.x * across,
          y: axis.y * across,
          z: axis.z * across,
          w,
        });
        return {
          value: pack(sine, cosine),
          rate: pack(speed * cosine, -speed * sine),
        };
      },
      bound: (from, to) => {
        const [, r1, r2, r3, r4] = curveBounds(
          angle,
          piece,
          [0],
          from - start,
          to - start,
          DERIVATIVES,
        );
        return chainBounds(
          [1, 1, 1, 1, 1],
          onSpan([0, half * r1, half * r2, half * r3, half * r4], to - from),
        );
      },
    };
  }

  /** The attitude of the way is a spline and only near to unit length. */
  function leastFrame(
    pace: number,
    piece: number,
    from: number,
    to: number,
  ): number {
    const base: number = attitude.times[piece]!;
    const range = cubicRange(
      progress.coefficients,
      4 * pace,
      from - progress.times[pace]!,
      to - progress.times[pace]!,
    );
    const [low, high]: readonly [number, number] = [
      range.least - base,
      range.greatest - base,
    ];
    const read = (at: number): readonly number[] => COMPONENTS.map((c) =>
      cubicValue(attitude.coefficients, 4 * (4 * piece + c), at),
    );
    return leastLength(
      read(low),
      read(high),
      curveBounds(attitude, piece, COMPONENTS, low, high, ORDER_2)[2] * (high - low) * (high - low) / 8,
    );
  }

  function finish(): Float64Array | undefined {
    const final = terminalOfWay(attitude, progress);
    const last = progress.times.at(-1)!;
    if (!final && !clocks.some((curve) => curve.terminal && last >= curve.times.at(-1)!))
      return undefined;
    const value = (curve: IAutoMovieStagedCurve, at: number): Float64Array => {
      const out = new Float64Array(curve.width);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, at, "right", out);
      return out;
    };
    const rotation = (v: Float64Array): IAutoMovieQuaternion =>
      ({ x: v[0]!, y: v[1]!, z: v[2]!, w: v[3]! });
    let result = rotation(final ?? value(attitude, value(progress, last)[0]!));
    if (support) result = Q.multiply(rotation(value(support, last)), result);
    for (const { axis, angle } of turns) {
      const half = AutoMovieGeometryMath.radians(value(angle, last)[0]!) / 2;
      const sine = AutoMovieGeometryMath.sin(half);
      result = Q.multiply(result, {
        x: axis.x * sine, y: axis.y * sine, z: axis.z * sine, w: AutoMovieGeometryMath.cos(half),
      });
    }
    return Float64Array.of(result.x, result.y, result.z, result.w);
  }

  function product(factors: readonly IFactor[], second: number): ITurning {
    return factors.map((one) => one.read(second)).reduce((a, b) => ({
      value: Q.multiply(a.value, b.value),
      rate: add(Q.multiply(a.rate, b.value), Q.multiply(a.value, b.rate)),
    }));
  }

  function add(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion {
    return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z, w: a.w + b.w };
  }

  function listed(
    { value, rate }: ITurning,
  ): { readonly value: readonly number[]; readonly rate: readonly number[] } {
    return {
      value: [value.x, value.y, value.z, value.w],
      rate: [rate.x, rate.y, rate.z, rate.w],
    };
  }
}

/** Derivatives in fractions of this interval, before multiplying the factors. */
function onSpan([value, speed, bend, jerk, fourth]: Bounds, h: number): Bounds {
  return [value, speed * h, bend * h * h, jerk * h * h * h, fourth * h * h * h * h];
}
