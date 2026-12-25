import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ReportDamage } from "./ReportDamage";
import { leavesSphere } from "./leavesSphere";
import { pointsAt } from "./pointsAt";

/** Tolerance of the length of a quaternion, that of `IAutoMovieRigidTransform`. */
const UNIT: number = 1e-6;

/**
 * Least length of a quaternion in the middle of a piece. Brought to unit length, a
 * rounding error there grows by a factor of 2 at most.
 */
const MIDDLE: number = 0.5;

const WIDTHS: Readonly<Record<IAutoMovieStagedCurve["kind"], number>> = {
  scalar: 1,
  place: 3,
  attitude: 4,
};

/**
 * Test the lengths and the times of one curve, its passes, and the lengths of its quaternions.
 *
 * A knot inside a cubic between two knots of length 1 may lie off the unit sphere as far as `leavesSphere` tells.
 */
export function checkCurve(
  curve: IAutoMovieStagedCurve,
  segments: readonly (string | number)[],
  report: ReportDamage,
): void {
  const { width, times, coefficients, repeats } = curve;
  const pieces: number = times.length - 1;
  if (width !== WIDTHS[curve.kind])
    return report([...segments, "width"], width, `${WIDTHS[curve.kind]} for a curve of the kind ${curve.kind}`);
  if (pieces < 1)
    return report([...segments, "times"], times.length, "At least two times");
  if (coefficients.length !== 4 * width * pieces)
    return report([...segments, "coefficients"], coefficients.length, `${4 * width * pieces} numbers for ${pieces} pieces of width ${width}`);
  for (let i: number = 0; i < times.length; ++i)
    if (!Number.isFinite(times[i]!))
      return report([...segments, "times", i], times[i]!, "A finite second");
  const rising: number = times.findIndex(
    (second, index) => index > 0 && (times[index - 1]! < second) === false,
  );
  if (rising > 0)
    return report([...segments, "times", rising], times[rising]!, `A second behind ${times[rising - 1]!}`);
  for (let i: number = 0; i < coefficients.length; ++i)
    if (!Number.isFinite(coefficients[i]!))
      return report([...segments, "coefficients", i], coefficients[i]!, "A finite coefficient");
  if (repeats) {
    const { count, rise } = repeats;
    if (!pointsAt(count - 2, Infinity))
      return report([...segments, "repeats", "count"], count, "A whole number from 2 on");
    if (rise.length !== width)
      return report([...segments, "repeats", "rise"], rise.length, `${width} numbers, one for each component`);
    for (let i: number = 0; i < rise.length; ++i)
      if (!Number.isFinite(rise[i]!))
        return report([...segments, "repeats", "rise", i], rise[i]!, "A finite rise");
    // A rise of the four numbers of an attitude is no turn.
    const turned: number = curve.kind === "attitude"
      ? rise.findIndex((one) => one !== 0)
      : -1;
    if (turned >= 0)
      return report([...segments, "repeats", "rise", turned], rise[turned]!, "0 for an attitude");
  }
  if (curve.kind !== "attitude") return;
  const lengths: (readonly [number, number, number])[] = [];
  for (let i: number = 0; i < pieces; ++i) {
    const span: number = times[i + 1]! - times[i]!;
    const base: number = 16 * i;
    const lengthAt = (u: number): number => {
      let squared: number = 0;
      for (let first: number = base; first < base + 16; first += 4) {
        const value: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
          coefficients,
          first,
          u,
        );
        squared += value * value;
      }
      return Math.sqrt(squared);
    };
    const interior: number = certifiedMinNorm(coefficients, base, 0, span, MIDDLE);
    lengths.push([lengthAt(0), interior, lengthAt(span)]);
  }
  const isNear = (length: number, most: number): boolean => Math.abs(length - 1) <= most;
  const isUnit = (knot: number): boolean =>
    (knot === 0 || isNear(lengths[knot - 1]![2], UNIT)) &&
    (knot === pieces || isNear(lengths[knot]![0], UNIT));
  const isWhole = (length: number, knot: number): boolean =>
    isNear(length, UNIT) || isNear(length, UNIT + leavesSphere(curve, knot, isUnit));
  for (const [i, [begin, middle, end]] of lengths.entries()) {
    const found: number | undefined = !isWhole(begin, i)
      ? begin
      : !isWhole(end, i + 1)
        ? end
        : middle >= MIDDLE
          ? undefined
          : middle;
    if (found !== undefined)
      return report(
        [...segments, "coefficients", 16 * i],
        found,
        `A quaternion of length 1 within ${UNIT} at both ends of the piece, or as near to it as the chord between the next knots of that length, and of at least ${MIDDLE} in its middle`,
      );
  }
}

/**
 * Sound whole-piece lower bound on `||q(u)||` over `u in [a, b]` using exact quadratic derivative
 * extrema `L = sqrt(sum_c max_{[a,b]} |q_c'(u)|^2)` and Lipschitz branch-and-bound.
 * Returns a value `>= threshold` only when proven across the entire interval, or a value `< threshold`
 * (an observed low norm or uncertified conservative lower bound) otherwise.
 */
function certifiedMinNorm(
  coefficients: Float64Array,
  base: number,
  a: number,
  b: number,
  threshold: number,
  depth: number = 0,
): number {
  const mid: number = a + (b - a) / 2;
  let sq: number = 0;
  let lipSq: number = 0;
  for (let c: number = 0; c < 16; c += 4) {
    const c0: number = coefficients[base + c]!;
    const c1: number = coefficients[base + c + 1]!;
    const c2: number = coefficients[base + c + 2]!;
    const c3: number = coefficients[base + c + 3]!;
    const val: number = c0 + mid * (c1 + mid * (c2 + mid * c3));
    sq += val * val;
    const da: number = Math.abs(c1 + a * (2 * c2 + 3 * c3 * a));
    const db: number = Math.abs(c1 + b * (2 * c2 + 3 * c3 * b));
    let maxD: number = da > db ? da : db;
    if (c3 !== 0) {
      const vertex: number = -c2 / (3 * c3);
      if (vertex > a && vertex < b) {
        const dv: number = Math.abs(c1 + vertex * (2 * c2 + 3 * c3 * vertex));
        if (dv > maxD) maxD = dv;
      }
    }
    lipSq += maxD * maxD;
  }
  const midNorm: number = Math.sqrt(sq);
  if (midNorm < threshold) return midNorm;
  const lb: number = midNorm - 0.5 * (b - a) * Math.sqrt(lipSq);
  if (lb >= threshold) return lb;
  if (depth >= 12 || !(mid > a && mid < b)) return Math.max(0, lb);
  const left: number = certifiedMinNorm(coefficients, base, a, mid, threshold, depth + 1);
  if (left < threshold) return left;
  return certifiedMinNorm(coefficients, base, mid, b, threshold, depth + 1);
}
