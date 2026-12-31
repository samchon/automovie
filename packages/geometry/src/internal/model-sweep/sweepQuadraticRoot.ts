import {
  integerMotionKeyCoefficients,
  makeMotionKeyFraction,
  scaleMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";
import type { IGridRoot } from "../exact-polynomials/solveUnitPolynomialRoots/IGridRoot";
import { primitive } from "../exact-polynomials/solveUnitPolynomialRoots/primitive";
import type { ISweepRoot } from "./ISweepRoot";
import { SWEEP_SCALE } from "./SWEEP_SCALE";

/**
 * Refine a root of a quadratic that its enclosure names. The radical is taken on the grid on
 * which angles become ways, so that nothing cancels against the start angle. A perfect square
 * decides a rational tie between axes.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the roots of a quadratic
 */
export function sweepQuadraticRoot(
  p: readonly [IMotionKeyFraction, IMotionKeyFraction, IMotionKeyFraction],
  root: IGridRoot,
): ISweepRoot {
  const positive: boolean = p[2].numerator > 0n;
  const coefficients: bigint[] = primitive(
    integerMotionKeyCoefficients(
      positive ? p : p.map((x: IMotionKeyFraction): IMotionKeyFraction => scaleMotionKeyFraction(x, -1n)),
    ),
  );
  const a: bigint = coefficients[2]!;
  const b: bigint = coefficients[1]!;
  const c: bigint = coefficients[0]!;
  const discriminant: bigint = b * b - 4n * a * c;
  const upper: boolean = (root.after > 0) === positive;
  const scaled: bigint = discriminant * SWEEP_SCALE * SWEEP_SCALE;
  const radical: bigint = integerSqrt(scaled);
  const exact: boolean = radical * radical === scaled;
  const base: bigint = -b * SWEEP_SCALE + (upper ? radical : -radical);
  const denominator: bigint = 2n * a * SWEEP_SCALE;
  const lower: IMotionKeyFraction = makeMotionKeyFraction(
    base - (!upper && !exact ? 1n : 0n),
    denominator,
  );
  const higher: IMotionKeyFraction = makeMotionKeyFraction(
    base + (upper && !exact ? 1n : 0n),
    denominator,
  );
  return {
    low: root.start,
    high: root.end,
    equation: coefficients.join(","),
    ...(exact ? { exact: lower } : { refined: [lower, higher] as const }),
  };
}
