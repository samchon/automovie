import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  maxMotionKeyFraction,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  sqrtMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import {
  solveUnitPolynomialRoots,
  type IUnitPolynomialRootInterval,
} from "../../exact-polynomials/solveUnitPolynomialRoots";
import type { IHermiteRate } from "./IHermiteRate";
import { dotMotionKeyFractions } from "./dotMotionKeyFractions";
import { squareMotionKeyFraction } from "./squareMotionKeyFraction";

/**
 * Estimate the peak speed of a cubic Hermite segment over its unit share, or
 * `undefined` when the certified enclosure is wider than 2⁻⁴⁰ relative.
 */
export function hermitePeak(
  rates: readonly IHermiteRate[],
): number | undefined {
  const evaluate = (
    { a, b, c }: IHermiteRate,
    u: IMotionKeyFraction,
  ): IMotionKeyFraction =>
    addMotionKeyFractions(
      c,
      multiplyMotionKeyFractions(
        u,
        addMotionKeyFractions(b, multiplyMotionKeyFractions(a, u)),
      ),
    );
  const normSquared = (
    values: readonly IMotionKeyFraction[],
  ): IMotionKeyFraction =>
    dotMotionKeyFractions(values, values);
  const endpoint: IMotionKeyFraction = maxMotionKeyFraction(
    normSquared(rates.map(({ c }: IHermiteRate): IMotionKeyFraction => c)),
    normSquared(
      rates.map((v: IHermiteRate): IMotionKeyFraction =>
        evaluate(v, MOTION_KEY_ONE),
      ),
    ),
  );
  const vertices: (IMotionKeyFraction | undefined)[] = rates.map(
    ({ a, b }: IHermiteRate): IMotionKeyFraction | undefined =>
      a.numerator === 0n
        ? undefined
        : divideMotionKeyFractions(
            scaleMotionKeyFraction(b, -1n),
            scaleMotionKeyFraction(a, 2n),
          ),
  );
  if (rates.length === 1) {
    const vertex: IMotionKeyFraction | undefined = vertices[0];
    const maximum: IMotionKeyFraction =
      vertex !== undefined &&
      compareMotionKeyFractions(vertex, MOTION_KEY_ZERO) > 0 &&
      compareMotionKeyFractions(vertex, MOTION_KEY_ONE) < 0
        ? maxMotionKeyFraction(endpoint, squareMotionKeyFraction(evaluate(rates[0]!, vertex)))
        : endpoint;
    return sqrtMotionKeyFraction(maximum, 0);
  }
  const stationarity: IMotionKeyFraction[] = [
    MOTION_KEY_ZERO,
    MOTION_KEY_ZERO,
    MOTION_KEY_ZERO,
    MOTION_KEY_ZERO,
  ];
  for (const { a, b, c } of rates) {
    stationarity[0] =
      addMotionKeyFractions(stationarity[0]!, multiplyMotionKeyFractions(b, c));
    stationarity[1] = addMotionKeyFractions(
      stationarity[1]!,
      addMotionKeyFractions(squareMotionKeyFraction(b), scaleMotionKeyFraction(multiplyMotionKeyFractions(a, c), 2n)),
    );
    stationarity[2] =
      addMotionKeyFractions(stationarity[2]!, scaleMotionKeyFraction(multiplyMotionKeyFractions(a, b), 3n));
    stationarity[3] =
      addMotionKeyFractions(stationarity[3]!, scaleMotionKeyFraction(squareMotionKeyFraction(a), 2n));
  }
  return solveUnitPolynomialRoots(
    stationarity,
    (roots: readonly IUnitPolynomialRootInterval[]): number | undefined => {
      let lower: IMotionKeyFraction = endpoint;
      let upper: IMotionKeyFraction = endpoint;
      for (const { low, high } of roots) {
        // Any real sample lower-bounds the global peak. Each axis's exact
        // quadratic extrema enclose its speed component around every root.
        const center: IMotionKeyFraction = scaleMotionKeyFraction(addMotionKeyFractions(low, high), 1n, 2n);
        let lowerSquared: IMotionKeyFraction = MOTION_KEY_ZERO;
        let upperSquared: IMotionKeyFraction = MOTION_KEY_ZERO;
        for (const [axis, rate] of rates.entries()) {
          const vertex: IMotionKeyFraction | undefined = vertices[axis];
          let max: IMotionKeyFraction = maxMotionKeyFraction(
            squareMotionKeyFraction(evaluate(rate, low)),
            squareMotionKeyFraction(evaluate(rate, high)),
          );
          if (
            vertex !== undefined &&
            compareMotionKeyFractions(low, vertex) < 0 &&
            compareMotionKeyFractions(vertex, high) < 0
          )
            max = maxMotionKeyFraction(max, squareMotionKeyFraction(evaluate(rate, vertex)));
          lowerSquared = addMotionKeyFractions(lowerSquared, squareMotionKeyFraction(evaluate(rate, center)));
          upperSquared = addMotionKeyFractions(upperSquared, max);
        }
        lower = maxMotionKeyFraction(lower, lowerSquared);
        upper = maxMotionKeyFraction(upper, upperSquared);
      }
      if (compareMotionKeyFractions(lower, upper) === 0)
        return sqrtMotionKeyFraction(lower, 0);
      const L: number = sqrtMotionKeyFraction(lower, -1);
      const U: number = sqrtMotionKeyFraction(upper, 1);
      if (U === Infinity) return undefined;
      const estimate: number = sqrtMotionKeyFraction(lower, 0);
      const floor: IMotionKeyFraction = toMotionKeyFraction(L);
      const rounded: IMotionKeyFraction = toMotionKeyFraction(estimate);
      const tolerance: IMotionKeyFraction = maxMotionKeyFraction(
        scaleMotionKeyFraction(floor, 1n, 1n << 40n),
        toMotionKeyFraction(Number.MIN_VALUE),
      );
      return compareMotionKeyFractions(
        maxMotionKeyFraction(subtractMotionKeyFractions(rounded, floor), subtractMotionKeyFractions(toMotionKeyFraction(U), rounded)),
        tolerance,
      ) <= 0
        ? estimate
        : undefined;
    },
  );
}
