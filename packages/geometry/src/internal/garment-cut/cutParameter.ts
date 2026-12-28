import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { measure } from "../curve/engineCurveLengthQuadrature64/measure";
import { polynomialUnitRoots } from "../exact-polynomials/polynomialUnitRoots";
import { weldDistance } from "../mesh-topology/weldDistance";
import { cutLength } from "./cutLength";

/** One bisection per binary64 significand bit for a station near a zero-speed end. */
const MAX_ITERATIONS: number = 53;

/**
 * Relative garment station tolerance (`1e-5 * total`, 0.01 mm on a 1 m seam), matching
 * garment finish tolerance and 1000x finer than typical garment panel mesh spacing.
 */
const STATION_TOLERANCE_SHARE: number = 1e-5;

/**
 * Relative quadrature tolerance (`1e-6 * total`), 10x tighter than `STATION_TOLERANCE_SHARE`
 * so accumulated incremental quadrature error stays strictly below station tolerance.
 */
const QUADRATURE_TOLERANCE_SHARE: number = 1e-6;

/**
 * The parameter at which a curve is cut by a coordinate, a length or a share of its length.
 *
 * A coordinate can be met several times, so all roots are found, tangencies too, before one
 * is taken.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): a share of the length told from one of the parameter
 */
export function cutParameter(
  control: readonly IAutoMovieVector2[],
  mode: "x" | "y" | "length" | "fraction",
  amount: number,
): number | undefined {
  if (mode === "x" || mode === "y") {
    const a: number = control[0]![mode];
    const b: number = control[1]![mode];
    const c: number = control[2]![mode];
    const roots: number[] = polynomialUnitRoots(
      control.length === 3
        ? [a - amount, 2 * (b - a), a - 2 * b + c]
        : [
            a - amount,
            3 * (b - a),
            3 * (a - 2 * b + c),
            control[3]![mode] - a + 3 * (b - c),
          ],
    );
    return roots.length === 1 ? roots[0] : undefined;
  }
  const degree: number = control.length - 1;
  if (degree < 1) return undefined;
  const vx: Float64Array = new Float64Array(degree);
  const vy: Float64Array = new Float64Array(degree);
  for (let i: number = 0; i < degree; ++i) {
    vx[i] = degree * (control[i + 1]!.x - control[i]!.x);
    vy[i] = degree * (control[i + 1]!.y - control[i]!.y);
  }
  const scratchX: Float64Array | null = degree > 3 ? new Float64Array(degree) : null;
  const scratchY: Float64Array | null = degree > 3 ? new Float64Array(degree) : null;
  const derivativeOut: [number, number, number] = [0, 0, 0];
  const domain: { start: number; end: number } = { start: 0, end: 1 };
  const pieces = [{ domain, derivative: evaluateDerivative }] as const;

  const polyLength: number = cutLength(control);
  if (!(polyLength > 0) || polyLength === Infinity) return undefined;
  const near: number = weldDistance(polyLength);
  // Two stated lengths can set the ends of a narrow cut. Their difference
  // must survive even where the whole edge is much longer than that cut.
  const quadrature = (span: number): number => mode === "length"
    ? near
    : Math.max(QUADRATURE_TOLERANCE_SHARE * span, near);
  let total: number | undefined = length(
    0,
    1,
    quadrature(polyLength),
  );
  if (total === undefined || total <= 0 || total === Infinity) return undefined;
  if (mode === "fraction" && polyLength > 2 * total) {
    total = length(0, 1, quadrature(total));
    if (total === undefined || total <= 0 || total === Infinity) return undefined;
  }
  const target: number = mode === "length" ? amount : amount * total;
  if (target < 0 || target > total) return undefined;
  if (target === 0) return 0;
  if (target === total) return 1;

  const stopTolerance: number = mode === "length" ? near : Math.max(STATION_TOLERANCE_SHARE * total, near);
  const quadPerUnit: number = quadrature(total);
  let low: number = 0;
  let lowDist: number = 0;
  let high: number = 1;
  let highDist: number = total;
  let t: number = 0.5;

  // Safeguarded Newton with incremental quadrature over the shorter bracket half.
  for (let iteration: number = 0; iteration < MAX_ITERATIONS; ++iteration) {
    let distance: number;
    if (t - low <= high - t) {
      const span: number | undefined = length(low, t, quadPerUnit * (t - low));
      if (span === undefined || span < 0) return undefined;
      distance = lowDist + span;
    } else {
      const span: number | undefined = length(t, high, quadPerUnit * (high - t));
      if (span === undefined || span < 0) return undefined;
      distance = highDist - span;
    }
    const diff: number = Math.abs(distance - target);
    if (diff <= stopTolerance) return t;
    if (t === low || t === high) return undefined;
    if (distance < target) {
      low = t;
      lowDist = distance;
    } else {
      high = t;
      highDist = distance;
    }
    const d: [number, number, number] = evaluateDerivative(t);
    const speed: number = hypotBinary64(d[0], d[1]);
    const next: number = speed > 0 ? t - (distance - target) / speed : NaN;
    t = next > low && next < high ? next : (low + high) / 2;
  }
  return undefined;

  function evaluateDerivative(u: number): [number, number, number] {
    if (degree === 1) {
      derivativeOut[0] = vx[0]!;
      derivativeOut[1] = vy[0]!;
      return derivativeOut;
    }
    const oneMinusU: number = 1 - u;
    if (degree === 2) {
      derivativeOut[0] = oneMinusU * vx[0]! + u * vx[1]!;
      derivativeOut[1] = oneMinusU * vy[0]! + u * vy[1]!;
      return derivativeOut;
    }
    if (degree === 3) {
      const a: number = oneMinusU * oneMinusU;
      const b: number = 2 * oneMinusU * u;
      const c: number = u * u;
      derivativeOut[0] = a * vx[0]! + b * vx[1]! + c * vx[2]!;
      derivativeOut[1] = a * vy[0]! + b * vy[1]! + c * vy[2]!;
      return derivativeOut;
    }
    for (let i: number = 0; i < degree; ++i) {
      scratchX![i] = vx[i]!;
      scratchY![i] = vy[i]!;
    }
    for (let last: number = degree - 1; last > 0; --last) {
      for (let i: number = 0; i < last; ++i) {
        scratchX![i] = oneMinusU * scratchX![i]! + u * scratchX![i + 1]!;
        scratchY![i] = oneMinusU * scratchY![i]! + u * scratchY![i + 1]!;
      }
    }
    derivativeOut[0] = scratchX![0]!;
    derivativeOut[1] = scratchY![0]!;
    return derivativeOut;
  }

  function length(
    start: number,
    end: number,
    deviation: number,
  ): number | undefined {
    const width: number = end - start;
    if (width <= 0) return 0;
    if (width <= 64 * Number.EPSILON * Math.max(1, end)) {
      const d: [number, number, number] = evaluateDerivative((start + end) / 2);
      const speed: number = hypotBinary64(d[0], d[1]);
      return speed === Infinity ? undefined : width * speed;
    }
    domain.start = start;
    domain.end = end;
    const result = measure(pieces, deviation, false);
    if (
      result.overflowedDerivative ||
      result.underflowingContribution ||
      result.overflowedContribution ||
      result.collapsedNode
    ) {
      return undefined;
    }
    return result.lengthMm;
  }
}
