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
  const knots: readonly number[] = [...new Set(curves.flatMap(curveKnots))].sort(
    (a, b) => a - b,
  );
  const pieces: readonly IPiece[] = knots.slice(1).map((end, index): IPiece => {
    const start: number = knots[index]!;
    const ranges: readonly IRange[] = curves.map((curve) => {
      const { coefficients, seconds } = curveStretch(curve, { start, end })!;
      const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(
        coefficients,
        0,
        0,
        seconds,
      );
      return { least, most: greatest };
    });
    return { start, end, isWithin: staysWithin(ranges) };
  });
  const swingAt = (
    second: number,
    side: "left" | "right",
  ): readonly [ICurveKnot, ICurveKnot] =>
    [readKnot(curves[0], second, side), readKnot(curves[1], second, side)];
  // Allocate 10% of the caller's angular budget (leaving 90% for fitCurve's two passes)
  // and 10% of the hard-border rounding guard so swingSize never flips keepRange's 1 + slack check.
  const swingTolerance = {
    angle: near * 0.1,
    share: slack * 0.1,
  };
  const sizeAt = (second: number, side: "left" | "right"): ICurveKnot => {
    const [x, y] = swingAt(second, side);
    const { size, slope } = swingSize(
      ball,
      bounds,
      x.value[0]!,
      y.value[0]!,
      swingTolerance,
    );
    return {
      second,
      value: [size],
      rate: [slope.x * x.rate[0]! + slope.y * y.rate[0]!],
    };
  };

  const kept: IKept[] = [];
  for (let first: number = 0; first < pieces.length; ++first) {
    if (pieces[first]!.isWithin) continue;
    let last: number = first;
    while (last + 1 < pieces.length && !pieces[last + 1]!.isWithin) ++last;
    const run: readonly number[] = knots.slice(first, last + 2);
    first = last;
    let widest = near;
    for (const second of run) {
      const [x, y] = swingAt(second, second === run[0] ? "right" : "left");
      widest =
        Math.max(widest, AutoMovieGeometryMath.hypot(x.value[0]!, y.value[0]!));
    }
    const size: IAutoMovieStagedCurve | string = fitCurve(
      "scalar",
      sizeAt,
      run,
      near / widest / 2,
      shortest,
    );
    // A swing that jumps through the middle has no direction there, and the check tells what is left of it.
    if (typeof size === "string") continue;
    const rested: IAutoMovieStagedCurve = keepRange(
      size,
      -Infinity,
      1,
      isRead,
      slack,
    );
    if (rested === size) continue;
    const cuts = [...new Set([...run, ...rested.times])].sort((a, b) => a - b);
    let next = 0;
    for (const span of changedSpans(size, rested)) {
      while (next < cuts.length && cuts[next]! <= span.start) ++next;
      const interior = next;
      while (next < cuts.length && cuts[next]! < span.end) ++next;
      const seconds = [span.start, ...cuts.slice(interior, next), span.end];
      const both: readonly (IAutoMovieStagedCurve | string)[] = [0, 1].map(
        (slot) =>
          fitCurve(
            "scalar",
            (second, side) => {
              const own: ICurveKnot = swingAt(second, side)[slot]!;
              const from: ICurveKnot = sizeAt(second, side);
              const to: ICurveKnot = readKnot(rested, second, side);
              if (from.value[0] === 0) return own;
              const share: number = to.value[0]! / from.value[0]!;
              return {
                second,
                value: [own.value[0]! * share],
                rate: [
                  own.rate[0]! * share + (own.value[0]! * (to.rate[0]! - share * from.rate[0]!)) / from.value[0]!,
                ],
              };
            },
            seconds,
            near,
            shortest,
          ),
      );
      if (
        both.every((curve): curve is IAutoMovieStagedCurve => typeof curve !== "string")
      )
        kept.push({ ...span, curves: both as IKept["curves"] });
    }
  }
  const end = knots.at(-1)!;
  const hold = curves.some((curve) => curve.terminal) ? swingAt(end, "right") : null;
  const size = hold
    ? swingSize(
        ball,
        bounds,
        hold[0].value[0]!,
        hold[1].value[0]!,
        swingTolerance,
      ).size
    : 0;
  const limit = size > 1 + slack && !isRead(end);
  if (kept.length === 0 && !limit) return null;
  const cuts = [...new Set([...knots, ...kept.flatMap(({ start, end }) => [start, end])])].sort(
    (a, b) => a - b,
  );
  const compose = (slot: 0 | 1): IAutoMovieStagedCurve => {
    const parts: IAutoMovieStagedCurve[] = [];
    let next = 0;
    for (let i = 1; i < cuts.length; ++i) {
      const start = cuts[i - 1]!;
      const end = cuts[i]!;
      const stop = kept[next];
      if (stop && start === stop.start) {
        parts.push(stop.curves[slot]);
        ++next;
        while (cuts[i]! < stop.end) ++i;
      } else {
        const { coefficients } = curveStretch(curves[slot], { start, end })!;
        parts.push({
          kind: "scalar",
          width: 1,
          times: Float64Array.of(start, end),
          coefficients,
        });
      }
    }
    const joined = chainCurves(parts);
    return hold ? {
      ...joined,
      terminal: Float64Array.of(hold[slot].value[0]! / (limit ? size : 1)),
    } : joined;
  };
  return [compose(0), compose(1)];

  /** Whether no swing between both ranges lies beyond the border. */
  function staysWithin(ranges: readonly IRange[]): boolean {
    const [x, y] = ranges as readonly [IRange, IRange];
    if (ball.border === undefined)
      return [x.least, x.most].every((first) => [y.least, y.most].every((
        second,
      ) =>
        AutoMovieGeometryRigRoomOperations.swingOf(ball, bounds, first, second).share <= 1 + slack));
    const reach: number = AutoMovieGeometryMath.hypot(x.most - x.least, y.most - y.least) /
      2;
    if (!(reach < 180)) return false;
    const { angle, most } = AutoMovieGeometryRigRoomOperations.borderAround(
      ball,
      (x.least + x.most) / 2,
      (y.least + y.most) / 2,
      reach,
    )!;
    return angle.most <= most.least;
  }
}

/** The values that a curve takes over all of its passes. */
function wholeRange(
  { times, coefficients, repeats, terminal }: IAutoMovieStagedCurve,
): IRange {
  const last: number = repeats === undefined
    ? 0
    : (repeats.count - 1) * repeats.rise[0]!;
  let [least, most]: [number, number] = [Infinity, -Infinity];
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const one = AutoMovieGeometryCubicPieceOperations.cubicRange(
      coefficients,
      4 * piece,
      0,
      times[piece + 1]! - times[piece]!,
    );
    least = Math.min(least, one.least);
    most = Math.max(most, one.greatest);
  }
  least += Math.min(0, last);
  most += Math.max(0, last);
  if (terminal) {
    least = Math.min(least, terminal[0]! + last);
    most = Math.max(most, terminal[0]! + last);
  }
  return { least, most };
}

/** The spans in which a curve with a rest has other pieces than the one without. */
function changedSpans(
  before: IAutoMovieStagedCurve,
  after: IAutoMovieStagedCurve,
): readonly IAutoMovieMotionInterval[] {
  const pieces: ReadonlyMap<number, number> = new Map(
    Array.from(before.times, (second, piece) => [second, piece]),
  );
  const spans: { start: number; end: number }[] = [];
  for (let piece: number = 0; piece < after.times.length - 1; ++piece) {
    const [start, end]: readonly [number, number] = [
      after.times[piece]!,
      after.times[piece + 1]!,
    ];
    const old: number | undefined = pieces.get(start);
    const isSame: boolean = old !== undefined && before.times[old +
      1] === end &&
      [0, 1, 2, 3].every((power) => before.coefficients[4 * old + power] === after.coefficients[4 * piece + power]);
    if (isSame) continue;
    const last = spans.at(-1);
    if (last?.end === start) last.end = end;
    else spans.push({ start, end });
  }
  return spans;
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
