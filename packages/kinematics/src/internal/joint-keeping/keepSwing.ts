import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigJointBall,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveKnot } from "../least-work/ICurveKnot";
import { chainCurves } from "../least-work/chainCurves";
import { curveKnots } from "../least-work/curveKnots";
import { curveStretch } from "../least-work/curveStretch";
import { fitCurve } from "../least-work/fitCurve";
import { readKnot } from "../least-work/readKnot";
import { keepRange } from "./keepRange";
import { swingSize } from "./swingSize";

/**
 * Let a swing of a ball rest at its border where its two curves would pass it together.
 *
 * Each of both numbers can lie within its own range while the border around both is passed. So the swing is one
 * way from the middle: its direction stays as it is, and its size comes to rest at the border as a coordinate
 * does at the end of its range. Where the size stays within, both curves keep their pieces bit for bit.
 *
 * @param curves The curve of each of both numbers, from the same begin to the same end.
 * @param isRead Whether something asks for one of both numbers itself at a second.
 * @param near Way past the border that counts as none, degrees. The new curves keep to half of it.
 * @param slack Share past the border that asks for no rest.
 * @param shortest Seconds below which nothing is halved any more.
 * @returns Both curves, or `null` where the swing stays within the border as it is.
 */
export function keepSwing(
  ball: IAutoMovieRigJointBall,
  bounds: AutoMovieGeometryRigRoomOperations.ISwingBounds,
  curves: readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve],
  isRead: (second: number) => boolean,
  near: number,
  slack: number,
  shortest: number,
): readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve] | null {
  if (staysWithin(curves.map(wholeRange))) return null;
  const knots: readonly number[] = [...new Set(curves.flatMap(curveKnots))].sort((a, b) => a - b);
  const pieces: readonly IPiece[] = knots.slice(1).map((end, index): IPiece => {
    const start: number = knots[index]!;
    const ranges: readonly IRange[] = curves.map((curve) => {
      const { coefficients, seconds } = curveStretch(curve, { start, end })!;
      const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 0, 0, seconds);
      return { least, most: greatest };
    });
    return { start, end, isWithin: staysWithin(ranges) };
  });
  const swingAt = (second: number, side: "left" | "right"): readonly [ICurveKnot, ICurveKnot] =>
    [readKnot(curves[0], second, side), readKnot(curves[1], second, side)];
  const sizeAt = (second: number, side: "left" | "right"): ICurveKnot => {
    const [x, y] = swingAt(second, side);
    const { size, slope } = swingSize(ball, bounds, x.value[0]!, y.value[0]!);
    return { second, value: [size], rate: [slope.x * x.rate[0]! + slope.y * y.rate[0]!] };
  };

  const kept: IKept[] = [];
  for (let first: number = 0; first < pieces.length; ++first) {
    if (pieces[first]!.isWithin) continue;
    let last: number = first;
    while (last + 1 < pieces.length && !pieces[last + 1]!.isWithin) ++last;
    const run: readonly number[] = knots.slice(first, last + 2);
    first = last;
    const widest: number = Math.max(near, ...run.map((second): number => {
      const [x, y] = swingAt(second, second === run[0] ? "right" : "left");
      return AutoMovieGeometryMath.hypot(x.value[0]!, y.value[0]!);
    }));
    const size: IAutoMovieStagedCurve | string = fitCurve("scalar", sizeAt, run, near / widest / 2, shortest);
    // A swing that jumps through the middle has no direction there, and the check tells what is left of it.
    if (typeof size === "string") continue;
    const rested: IAutoMovieStagedCurve = keepRange(size, -Infinity, 1, isRead, slack);
    if (rested === size) continue;
    for (const span of changedSpans(size, rested)) {
      const both: readonly (IAutoMovieStagedCurve | string)[] = [0, 1].map((slot) => fitCurve("scalar", (second, side) => {
        const own: ICurveKnot = swingAt(second, side)[slot]!;
        const from: ICurveKnot = sizeAt(second, side);
        const to: ICurveKnot = readKnot(rested, second, side);
        if (from.value[0] === 0) return own;
        const share: number = to.value[0]! / from.value[0]!;
        return {
          second,
          value: [own.value[0]! * share],
          rate: [own.rate[0]! * share + (own.value[0]! * (to.rate[0]! - share * from.rate[0]!)) / from.value[0]!],
        };
      }, secondsIn(span, [...run, ...rested.times]), near, shortest));
      if (both.every((curve): curve is IAutoMovieStagedCurve => typeof curve !== "string"))
        kept.push({ ...span, curves: both as IKept["curves"] });
    }
  }
  if (kept.length === 0) return null;
  const compose = (slot: 0 | 1): IAutoMovieStagedCurve => chainCurves([
    ...kept.map((one) => one.curves[slot]),
    ...secondsIn({ start: knots[0]!, end: knots.at(-1)! }, [...knots, ...kept.flatMap(({ start, end }) => [start, end])])
      .flatMap((end, index, all): readonly IAutoMovieStagedCurve[] => {
        const start: number | undefined = all[index - 1];
        if (start === undefined || kept.some((one) => one.start <= start && end <= one.end)) return [];
        const { coefficients } = curveStretch(curves[slot], { start, end })!;
        return [{ kind: "scalar", width: 1, times: Float64Array.of(start, end), coefficients }];
      }),
  ].sort((a, b) => a.times[0]! - b.times[0]!));
  return [compose(0), compose(1)];

  /** Whether no swing between both ranges lies beyond the border. */
  function staysWithin(ranges: readonly IRange[]): boolean {
    const [x, y] = ranges as readonly [IRange, IRange];
    if (ball.border === undefined)
      return [x.least, x.most].every((first) => [y.least, y.most].every((second) =>
        AutoMovieGeometryRigRoomOperations.swingOf(ball, bounds, first, second).share <= 1 + slack));
    const reach: number = AutoMovieGeometryMath.hypot(x.most - x.least, y.most - y.least) / 2;
    if (!(reach < 180)) return false;
    const { angle, most } = AutoMovieGeometryRigRoomOperations.borderAround(
      ball, (x.least + x.most) / 2, (y.least + y.most) / 2, reach,
    )!;
    return angle.most <= most.least;
  }
}

/** The values that a curve takes over all of its passes. */
function wholeRange({ times, coefficients, repeats }: IAutoMovieStagedCurve): IRange {
  const last: number = repeats === undefined ? 0 : (repeats.count - 1) * repeats.rise[0]!;
  let [least, most]: [number, number] = [Infinity, -Infinity];
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const one = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * piece, 0, times[piece + 1]! - times[piece]!);
    least = Math.min(least, one.least);
    most = Math.max(most, one.greatest);
  }
  return { least: least + Math.min(0, last), most: most + Math.max(0, last) };
}

/** The spans in which a curve with a rest has other pieces than the one without. */
function changedSpans(
  before: IAutoMovieStagedCurve,
  after: IAutoMovieStagedCurve,
): readonly IAutoMovieMotionInterval[] {
  const pieces: ReadonlyMap<number, number> = new Map(Array.from(before.times, (second, piece) => [second, piece]));
  const spans: { start: number; end: number }[] = [];
  for (let piece: number = 0; piece < after.times.length - 1; ++piece) {
    const [start, end]: readonly [number, number] = [after.times[piece]!, after.times[piece + 1]!];
    const old: number | undefined = pieces.get(start);
    const isSame: boolean = old !== undefined && before.times[old + 1] === end &&
      [0, 1, 2, 3].every((power) => before.coefficients[4 * old + power] === after.coefficients[4 * piece + power]);
    if (isSame) continue;
    const last = spans.at(-1);
    if (last?.end === start) last.end = end;
    else spans.push({ start, end });
  }
  return spans;
}

/** Both ends of a span and those of some seconds that lie inside, each once and rising. */
function secondsIn(
  { start, end }: IAutoMovieMotionInterval,
  seconds: readonly number[],
): readonly number[] {
  return [...new Set([start, ...seconds.filter((one) => one > start && one < end), end])].sort((a, b) => a - b);
}

/** The values between which a number stays. */
interface IRange {
  readonly least: number;
  readonly most: number;
}

/** Seconds between two knots of the curves. */
interface IPiece extends IAutoMovieMotionInterval {
  /** Whether the border is out of reach there. */
  readonly isWithin: boolean;
}

/** Both curves over the time in which the swing is held back. */
interface IKept extends IAutoMovieMotionInterval {
  readonly curves: readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve];
}
