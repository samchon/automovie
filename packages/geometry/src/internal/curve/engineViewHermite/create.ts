import type {
  IAutoMovieConstructionOutlineRange,
  IAutoMovieGeometryError,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryConstructionRelativeTolerance } from "../../../geometry/construction/AutoMovieGeometryConstructionRelativeTolerance";
import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { missGeometry } from "../../geometry-result/missGeometry";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { findRangeFault } from "./findRangeFault";
import { lowerFactor } from "./lowerFactor";

/**
 * Admit normalized source jets and an optional scalar hull bound.
 *
 * Every knot outside the range is reported, then every knot whose jet leaves it,
 * then every interval between admitted knots whose coefficients overflow.
 */
export function create(
  spline: IAutoMovieNaturalCubicSpline,
  knots: readonly IAutoMovieViewPart.IKnot[],
  range: IAutoMovieConstructionOutlineRange | undefined,
): IAutoMovieResult<IAutoMovieViewHermite.ICurve, IAutoMovieGeometryError, null> {
  const { xs, ys, curvatures }: IAutoMovieNaturalCubicSpline = spline;
  const n: number = xs.length;
  if (n < 2)
    return refuseGeometry("surface", "normalized source jets need a positive whole parameter span");
  // Read xs into a local typed array so neighbor widths are hoisted once and
  // never re-read across the 64-step inward range-clamping loops.
  const localXs: Float64Array = new Float64Array(n);
  for (let i: number = 0; i < n; ++i) localXs[i] = xs[i]!;
  const span: number = localXs[n - 1]! - localXs[0]!;
  // Own subtraction can overflow binary64 on wide representable spans.
  if (span <= 0 || span === Infinity)
    return refuseGeometry("surface", "normalized source jets need a positive whole parameter span");
  const crossed: IAutoMovieGeometryError | null = findRangeFault(range);
  if (crossed !== null) return { success: false, value: null, errors: [crossed] };
  const minimum: number = range?.minimum ?? -Infinity;
  const maximum: number = range?.maximum ?? Infinity;
  let maxAbs: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const a: number = Math.abs(ys[i]!);
    if (a > maxAbs) maxAbs = a;
  }
  if (Math.abs(minimum) !== Infinity && Math.abs(minimum) > maxAbs)
    maxAbs = Math.abs(minimum);
  if (Math.abs(maximum) !== Infinity && Math.abs(maximum) > maxAbs)
    maxAbs = Math.abs(maximum);
  const allowance: number =
    AutoMovieGeometryConstructionRelativeTolerance * maxAbs;

  const errors: IAutoMovieGeometryError[] = [];
  const refused: boolean[] = new Array<boolean>(n).fill(false);
  const refuse = (i: number, field: "value" | "jet", reason: string): void => {
    refused[i] = true;
    errors.push(missGeometry("surface", `source knot ${knots[i]!.site}${reason}`, {
      path: `$input.knots[${i}].${field}`,
      value: knots[i]![field],
    }));
  };
  const first: number[] = new Array<number>(n);
  const second: number[] = new Array<number>(n);
  for (let i: number = 0; i < n; i++) {
    const yi: number = ys[i]!;
    if (yi < minimum - allowance || yi > maximum + allowance)
      refuse(i, "value", `=${yi} is outside its declared range [${minimum}, ${maximum}]`);
    const k: number = i + 1 < n ? i : i - 1;
    const h: number = localXs[k + 1]! - localXs[k]!;
    const natural: number =
      (ys[k + 1]! - ys[k]!) / h -
      (h * (2 * curvatures[k]! + curvatures[k + 1]!)) / 6 +
      (i + 1 < n ? 0 : (h * (curvatures[k]! + curvatures[k + 1]!)) / 2);
    const jet: IAutoMovieViewPart.IKnot["jet"] = knots[i]!.jet;
    first[i] =
      jet?.first === null || jet?.first === undefined
        ? natural
        : jet.first / span;
    second[i] =
      jet?.second === null || jet?.second === undefined
        ? curvatures[i]!
        : jet.second / span / span;
  }
  if (range !== undefined) {
    for (let i: number = 0; i < n; i++) {
      // A knot outside the range has no control hull to judge.
      if (refused[i]!) continue;
      const yi: number = ys[i]!;
      const hasLeft: boolean = i > 0;
      const hasRight: boolean = i + 1 < n;
      const hLeft: number = hasLeft ? localXs[i]! - localXs[i - 1]! : 0;
      const hRight: number = hasRight ? localXs[i + 1]! - localXs[i]! : 0;
      // The parameter jets are multiplied before the control arithmetic;
      // recheck that actual arithmetic rather than assuming associativity.
      const inside = (m: number, a: number): boolean => {
        if (hasLeft) {
          const c1: number = yi + (-hLeft * m) / 5;
          if (c1 < minimum || c1 > maximum) return false;
          const c2: number = yi + (-2 * hLeft * m) / 5 + (hLeft * (hLeft * a)) / 20;
          if (c2 < minimum || c2 > maximum) return false;
        }
        if (hasRight) {
          const c1: number = yi + (hRight * m) / 5;
          if (c1 < minimum || c1 > maximum) return false;
          const c2: number = yi + (2 * hRight * m) / 5 + (hRight * (hRight * a)) / 20;
          if (c2 < minimum || c2 > maximum) return false;
        }
        return true;
      };
      const jet = knots[i]!.jet;
      const authored: boolean =
        jet !== undefined && (jet.first !== null || jet.second !== null);
      const f0: number = first[i]!;
      const s0: number = second[i]!;
      // An authored jet is never scaled, so its actual controls alone decide;
      // the quotient bound below can round under one while they lie in range.
      if (authored) {
        if (!inside(f0, s0))
          refuse(i, "jet", ": authored jet has no admitted range control hull; this sufficient hull refusal does not prove an actual curve violation");
        continue;
      }
      let factor: number = 1;
      const tighten = (d: number): void => {
        const limit: number =
          d > 0 ? (maximum - yi) / d : d < 0 ? (minimum - yi) / d : 1;
        if (limit < factor) factor = limit;
      };
      if (hasLeft) {
        tighten((-hLeft * f0) / 5);
        tighten((-2 * hLeft * f0) / 5 + (hLeft * (hLeft * s0)) / 20);
      }
      if (hasRight) {
        tighten((hRight * f0) / 5);
        tighten((2 * hRight * f0) / 5 + (hRight * (hRight * s0)) / 20);
      }
      // A downstream connection can retain this knot as a normalized jet.
      // Check that round trip too, before the jet becomes immutable.
      const transferable = (f: number): boolean => {
        const m: number = f0 * f;
        const a: number = s0 * f;
        return (
          inside(m, a) &&
          inside((m * span) / span, (a * span * span) / span / span)
        );
      };
      for (let step: number = 0; !transferable(factor) && step < 64; step++)
        factor = lowerFactor(factor);
      if (!transferable(factor)) {
        refuse(i, "value", ": parameter jets have no representable in-range control hull within 64 inward binary64 steps");
        continue;
      }
      first[i] = f0 * factor;
      second[i] = s0 * factor;
    }
  }
  const coefficients: number[][] = new Array(n - 1);
  for (let i: number = 0; i + 1 < n; i++) {
    // A refused knot leaves the interval no derivatives to interpolate.
    if (refused[i]! || refused[i + 1]!) continue;
    const h: number = localXs[i + 1]! - localXs[i]!;
    const c1: number = h * first[i]!;
    const c2: number = (h * (h * second[i]!)) / 2;
    const endSlope: number = h * first[i + 1]!;
    const endBend: number = h * (h * second[i + 1]!);
    const a: number = ys[i + 1]! - ys[i]! - c1 - c2;
    const b: number = endSlope - c1 - 2 * c2;
    const c: number = endBend - 2 * c2;
    const row: number[] = [
      c1,
      c2,
      10 * a - 4 * b + c / 2,
      -15 * a + 7 * b - c,
      6 * a - 3 * b + c / 2,
    ];
    // Opposite infinities would cancel to NaN, so check every term they come from.
    if ([2 * c2, endSlope, endBend, 15 * a, 7 * b, c, ...row].some(overflowsBinary64))
      errors.push(missGeometry("surface", `source interval ${i} has unrepresentable quintic coefficients`, {
        path: `$input.knots[${i}]`,
        value: [knots[i], knots[i + 1]],
      }));
    coefficients[i] = row;
  }
  return errors.length === 0
    ? { success: true, value: { xs, ys, first, second, coefficients } }
    : { success: false, value: null, errors };
}
