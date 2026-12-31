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
import type { IFitProof } from "../least-work/IFitProof";
import type { INumberRates } from "../least-work/INumberRates";
import { SHORTER } from "../least-work/SHORTER";
import { chainCurves } from "../least-work/chainCurves";
import { curveKnots } from "../least-work/curveKnots";
import { curveStretch } from "../least-work/curveStretch";
import { fitCurve } from "../least-work/fitCurve";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { numberRates } from "../least-work/numberRates";
import { readKnot } from "../least-work/readKnot";
import { reciprocalVariation } from "../least-work/reciprocalVariation";
import type { ISwingBorder } from "./ISwingBorder";
import { borderVariation } from "./borderVariation";
import { cornerSeconds } from "./cornerSeconds";
import { keepRange } from "./keepRange";
import { prepareSwingBorder } from "./prepareSwingBorder";
import { swingSize } from "./swingSize";
import { swingVariation } from "./swingVariation";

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
 * @param tell Receives both ends of what was compared at single seconds alone, such as through the middle or at a
 *   measured border that some way out of the middle passes more than once.
 * @param instants Seconds at which the size and both numbers are read from their law.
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
  tell: IFitProof["open"] = (): void => {},
  instants: readonly number[] = [],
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
  const border: ISwingBorder | null = ball.border === undefined ? null : prepareSwingBorder(ball, ball.border);
  /** Where the direction of the swing passes the measured border at a second. */
  const passAt = (second: number, side: "left" | "right"): IBorderPass => {
    const [x, y] = swingAt(second, side).map(({ value }): number => value[0]!);
    const { size } = swingSize(ball, bounds, x!, y!, PASS);
    // The middle itself has no direction, and any part of the border serves for it.
    const widen: number = size === 0 ? 1 : 1 / size;
    const { azimuth } = AutoMovieGeometryRigRoomOperations.swingOf(ball, bounds, x! * widen, y! * widen);
    return { azimuth, part: border!.partOf(azimuth) };
  };
  /** The parts of the border before and behind each second at which the swing passes a corner of it. */
  const turns: Map<number, Readonly<Record<"left" | "right", number>>> = new Map();
  const sizeAt = (second: number, side: "left" | "right"): ICurveKnot => {
    const [x, y] = swingAt(second, side);
    const [first, last]: readonly [number, number] = [x.value[0]!, y.value[0]!];
    const measured: ReturnType<typeof swingSize> = swingSize(ball, bounds, first, last, swingTolerance);
    const { size } = measured;
    const turn = turns.get(second);
    // At a corner of the border the size changes at one rate before it and at another one behind it.
    const slope = turn === undefined || size === 0
      ? measured.slope
      : border!.slopeAt(turn[side], passAt(second, side).azimuth, first, last);
    return {
      second,
      value: [size],
      rate: [slope.x * x.rate[0]! + slope.y * y.rate[0]!],
    };
  };

  /** Bound both numbers and their size over a part, or say whether a shorter one can have a bound. */
  const boundSwing = (start: number, end: number): IBoundSwing | "shorter" | "none" => {
    // Some way out of the middle passes the border more than once, so the size can jump.
    if (ball.border !== undefined && border === null) return "none";
    const [x, y] = curves.map((curve) => numberRates(curve, 0, { start, end }));
    if (!x || !y) return "shorter";
    return {
      own: [x, y],
      size: border === null
        ? swingVariation(bounds, x, y, end - start)
        : borderVariation(border, x, y, end - start, () => passAt((start + end) / 2, "left")),
    };
  };
  const unknownOf = (reason: "shorter" | "none"): Float64Array | null => (reason === "none" ? null : SHORTER);

  const kept: IKept[] = [];
  for (let first: number = 0; first < pieces.length; ++first) {
    if (pieces[first]!.isWithin) continue;
    let last: number = first;
    while (last + 1 < pieces.length && !pieces[last + 1]!.isWithin) ++last;
    const corners: readonly number[] = border === null
      ? []
      : pieces.slice(first, last + 1).flatMap((piece) => cornerSeconds(border, curves, piece));
    const [begins, stops]: readonly [number, number] = [knots[first]!, knots[last + 1]!];
    const run: readonly number[] = [...new Set([
      ...knots.slice(first, last + 2),
      ...corners,
      ...instants.filter((second) => begins < second && second < stops),
    ])].sort((a, b) => a - b);
    for (const second of corners) {
      const at: number = run.indexOf(second);
      const beside = (other: number | undefined): number | undefined =>
        other === undefined ? undefined : passAt((second + other) / 2, "left").part;
      const [left, right] = [beside(run[at - 1]), beside(run[at + 1])];
      turns.set(second, { left: (left ?? right)!, right: (right ?? left)! });
    }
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
      false,
      {
        rates: (start, end) => {
          const swing = boundSwing(start, end);
          return typeof swing === "string" ? unknownOf(swing) : swing.size.rates;
        },
        open: tell,
      },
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
            false,
            {
              rates: (start, end) => {
                const swing = boundSwing(start, end);
                if (typeof swing === "string") return unknownOf(swing);
                const rest: INumberRates | null = numberRates(rested, 0, { start, end });
                const { rates, least } = swing.size;
                // In the middle the swing has no direction, so its share has no bound there.
                if (rest === null || least <= 0) return SHORTER;
                return multiplyVariation(
                  multiplyVariation(swing.own[slot]!.rates, rest.rates),
                  reciprocalVariation(rates, least),
                );
              },
              open: tell,
            },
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
    if (reach >= 180) return false;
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

/** How closely a swing is brought to the border where a bound is read there. */
const PASS: Parameters<typeof swingSize>[4] = { angle: 1e-7, share: 1e-9 };

/** Where a direction passes a measured border. */
interface IBorderPass {
  /** Degrees around the pole. */
  readonly azimuth: number;

  /** Number of the part between two rows. */
  readonly part: number;
}

/** What bounds a swing over a part. */
interface IBoundSwing {
  readonly own: readonly [INumberRates, INumberRates];
  readonly size: ReturnType<typeof swingVariation>;
}

/** Both curves over the time in which the swing is held back. */
interface IKept extends IAutoMovieMotionInterval {
  readonly curves: readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve];
}
