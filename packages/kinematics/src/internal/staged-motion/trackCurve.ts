import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveStretch } from "../least-work/ICurveStretch";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveStretch } from "../least-work/curveStretch";
import { curveVariation } from "../least-work/curveVariation";
import type { ICurveTrack } from "./ICurveTrack";
import { unrollCurve } from "./unrollCurve";

/**
 * Cut a curve at its knots inside an interval, sum the way of each component from knot
 * to knot, and precompute per-stretch variation and prefix-area bounds once.
 * An interval of no length has one knot and no stretch.
 */
export function trackCurve(
  written: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
): ICurveTrack {
  const curve: IAutoMovieStagedCurve = unrollCurve(written, { start, end });
  const { width } = curve;
  const inside: readonly number[] = [...new Set(
    Array.from(curve.times).filter((second) => second > start && second < end),
  )].sort((a, b) => a - b);
  const knots: Float64Array = Float64Array.from(
    start < end ? [start, ...inside, end] : [start],
  );
  const count: number = Math.max(0, knots.length - 1);
  const stretches: ICurveStretch[] = [];
  const ways: Float64Array = new Float64Array(width * knots.length);
  const moved: Int32Array = new Int32Array(width * knots.length);
  const maxVal: Float64Array = new Float64Array(count);
  const maxRate1: Float64Array = new Float64Array(count);
  const maxRate2: Float64Array = new Float64Array(count);
  const prefixRate1Area: Float64Array = new Float64Array(count + 1);
  const isAttitude: boolean = width === 4;
  const attRate1: Float64Array | null = isAttitude
    ? new Float64Array(count)
    : null;
  const attRate2: Float64Array | null = isAttitude
    ? new Float64Array(count)
    : null;
  const prefixAttRate1Area: Float64Array | null = isAttitude
    ? new Float64Array(count + 1)
    : null;
  const quatNorm0: Float64Array | null = isAttitude
    ? new Float64Array(count)
    : null;

  for (let knot: number = 1; knot < knots.length; ++knot) {
    const i: number = knot - 1;
    const stretch: ICurveStretch | null = curveStretch(curve, {
      start: knots[i]!,
      end: knots[knot]!,
    });
    if (!stretch)
      throw new Error(`A curve has a knot between ${knots[i]} and ${knots[knot]} s that its times do not name.`);
    stretches.push(stretch);
    for (let at: number = width * knot; at < width * (knot + 1); ++at) {
      const way: number = AutoMovieGeometryCubicPieceOperations.cubicTravel(
        stretch.coefficients,
        4 * (at % width),
        0,
        stretch.seconds,
      );
      ways[at] = ways[at - width]! + way;
      moved[at] = moved[at - width]! + (way === 0 ? 0 : 1);
    }
    const row: Float64Array = curveVariation(stretch);
    const val: number = row[0]!;
    const r1: number = row[1]!;
    const r2: number = row[2]!;
    maxVal[i] = val;
    maxRate1[i] = r1;
    maxRate2[i] = r2;
    prefixRate1Area[knot] = prefixRate1Area[i]! + stretch.seconds * r1;
    if (isAttitude) {
      const turn: number = attitudeVariation(stretch)[1]!;
      attRate1![i] = turn;
      attRate2![i] = turn === Infinity
        ? Infinity
        : (r1 > 0 ? (turn * r2) / r1 : (2 * r2) / val) + (turn * turn) / 2;
      prefixAttRate1Area![knot] =
        prefixAttRate1Area![i]! + stretch.seconds * turn;
      const c: Float64Array = stretch.coefficients;
      quatNorm0![i] = AutoMovieGeometryMath.hypot(c[0]!, c[4]!, c[8]!, c[12]!);
    }
  }
  return {
    width,
    knots,
    stretches,
    ways,
    moved,
    maxVal,
    maxRate1,
    maxRate2,
    prefixRate1Area,
    attRate1,
    attRate2,
    prefixAttRate1Area,
    quatNorm0,
  };
}
