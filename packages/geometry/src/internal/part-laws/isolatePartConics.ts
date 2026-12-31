import type { IAutoMovieModelUnknown } from "@automovie/interface";

import {
  type IMotionKeyFraction,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { encloseUnitPolynomialRoots } from "../exact-polynomials/solveUnitPolynomialRoots";
import { type Polynomial, add, multiply, projectQuadratics } from "./partPolynomial";

interface IDistance {
  readonly delta: readonly Polynomial[];
  readonly radius: IMotionKeyFraction;
}

/** Project two independent squared distances onto each remaining slide axis. */
export function isolatePartConics(
  members: readonly IAutoMovieModelUnknown[],
  u: number,
  v: number,
  distances: readonly IDistance[],
): readonly (readonly [number, number])[] | undefined {
  const x = project(u, v);
  if (!x?.length) return x === undefined ? undefined : [];
  const y = project(v, u);
  if (!y) return undefined;
  // Two conics give at most four roots per axis. Substitution in every original
  // equation discards spurious pairings and enforces all other distances.
  return x.flatMap((a) => y.map((b): readonly [number, number] => [a, b]));

  function project(keep: number, remove: number): readonly number[] | undefined {
    const { min, max } = members[keep]!;
    const low = toMotionKeyFraction(min);
    const width = subtractMotionKeyFractions(toMotionKeyFraction(max), low);
    let first: readonly [Polynomial, Polynomial, Polynomial] | undefined;
    for (const { delta, radius } of distances) {
      // Express the squared gap as A y² + B(t) y + C(t), where
      // x = min + t (max - min). A is the sum of squared y coefficients.
      let a: Polynomial = [MOTION_KEY_ZERO];
      let b: Polynomial = [MOTION_KEY_ZERO];
      let c: Polynomial = [subtractMotionKeyFractions(MOTION_KEY_ZERO, multiplyMotionKeyFractions(radius, radius))];
      for (const axis of delta) {
        const x = [
          addMotionKeyFractions(axis[members.length]!, multiplyMotionKeyFractions(axis[keep]!, low)),
          multiplyMotionKeyFractions(axis[keep]!, width),
        ];
        const y = [axis[remove]!];
        a = add(a, multiply(y, y));
        const xy = multiply(x, y);
        b = add(b, add(xy, xy));
        c = add(c, multiply(x, x));
      }
      let polynomial: Polynomial;
      if (!a[0]!.numerator) polynomial = c;
      else if (!first) {
        first = [a, b, c];
        continue;
      } else polynomial = projectQuadratics(first, [a, b, c]);
      if (polynomial.every((value) => !value.numerator)) continue;
      const roots = encloseUnitPolynomialRoots(polynomial, min, max, low, width);
      const values: number[] = roots.atStart === 0 ? [min] : [];
      for (const root of roots.interior) values.push(root.start + (root.end - root.start) / 2);
      if (roots.atEnd === 0) values.push(max);
      return values;
    }
    return undefined;
  }
}
