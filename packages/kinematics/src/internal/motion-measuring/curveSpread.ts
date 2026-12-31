import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveSpread } from "./ICurveSpread";
import { SPREAD_ROUNDING } from "./SPREAD_ROUNDING";

/**
 * Bound how far a curve can be over a span from what it is in the middle.
 *
 * A cubic is its own Taylor sum, so its three derivatives in the middle bound it over the whole span. What
 * rounding adds is a share of the sizes of all its terms.
 *
 * @returns Zeros where it stays the same, and infinities where a knot lies inside of the span.
 */
export function curveSpread(
  { coefficients, repeats, times, width }: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
): ICurveSpread {
  const passes: number = repeats?.count ?? 1;
  const from = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, start, "right", passes);
  const to = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, end, "left", passes);
  if (from.piece !== to.piece || from.pass !== to.pass || from.outside !== to.outside)
    return UNBOUNDED;
  // Before its first knot and behind its last one a curve holds a value, but not the same one.
  if (from.outside) return from.seconds === to.seconds ? NONE : UNBOUNDED;
  const middle: number = start + (end - start) / 2;
  const { seconds } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, middle, "right", passes);
  const half: number = Math.max(middle - start, end - middle) * (1 + SPREAD_ROUNDING);
  const reach: number = seconds + half;
  const { hypot } = AutoMovieGeometryMath;
  let [rate, bend, twist]: [number, number, number] = [0, 0, 0];
  let [values, rates, bends]: [number, number, number] = [0, 0, 0];
  for (let component: number = 0; component < width; ++component) {
    const at: number = 4 * (width * from.piece + component);
    const a: number = Math.abs(coefficients[at]!);
    const b: number = Math.abs(coefficients[at + 1]!);
    const c: number = Math.abs(coefficients[at + 2]!);
    const d: number = Math.abs(coefficients[at + 3]!);
    rate = hypot(rate, AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, at, seconds));
    bend = hypot(bend, AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, at, seconds));
    twist = hypot(twist, 6 * d);
    values += a + reach * (b + reach * (c + reach * d)) + Math.abs(from.pass * (repeats?.rise[component] ?? 0));
    rates += b + reach * (2 * c + 3 * reach * d);
    bends += 2 * c + 6 * reach * d;
  }
  if (rate === 0 && bend === 0 && twist === 0) return NONE;
  return {
    value: half * (rate + half * (bend / 2 + half * twist / 6)) + SPREAD_ROUNDING * values,
    rate: half * (bend + half * twist / 2) + SPREAD_ROUNDING * rates,
    bend: half * twist + SPREAD_ROUNDING * bends,
  };
}

const NONE: ICurveSpread = { value: 0, rate: 0, bend: 0 };
const UNBOUNDED: ICurveSpread = { value: Infinity, rate: Infinity, bend: Infinity };
