import type { IAutoMovieMotionInterval } from "@automovie/interface";

import {
  absMotionKeyFraction,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  maxMotionKeyFraction,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  sqrtMotionKeyFraction,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IFirstProjectilePlaneContactPlaneCrossing } from "./IFirstProjectilePlaneContactPlaneCrossing";
import type { IFirstProjectilePlaneContactPlaneGap } from "./IFirstProjectilePlaneContactPlaneGap";
import { bracketPlaneRoot } from "./bracketPlaneRoot";
import { rationalPlaneRoot } from "./rationalPlaneRoot";

/** Select the descending root or an isolated tangent from positive clearance. */
export function enteringPlaneRoot(
  gap: IFirstProjectilePlaneContactPlaneGap,
  begin: IMotionKeyFraction,
  close: IMotionKeyFraction,
  start: number,
  end: number,
  includeEnd: boolean,
): IFirstProjectilePlaneContactPlaneCrossing | undefined {
  const { quadratic: a, linear: b, constant: c }: IFirstProjectilePlaneContactPlaneGap = gap;
  if (a.numerator === 0n)
    return b.numerator >= 0n
      ? undefined
      : rationalPlaneRoot(
          divideMotionKeyFractions(scaleMotionKeyFraction(c, -1n), b),
          "entry",
          begin,
          close,
          includeEnd,
        );
  const discriminant: IMotionKeyFraction = subtractMotionKeyFractions(
    multiplyMotionKeyFractions(b, b),
    scaleMotionKeyFraction(multiplyMotionKeyFractions(a, c), 4n),
  );
  if (discriminant.numerator < 0n) return undefined;
  if (discriminant.numerator === 0n)
    return rationalPlaneRoot(
      divideMotionKeyFractions(scaleMotionKeyFraction(b, -1n), scaleMotionKeyFraction(a, 2n)),
      "tangent",
      begin,
      close,
      includeEnd,
    );

  // The descending root obeys 2at + b = -sqrt(discriminant). Comparing
  // on the negative branch by squared magnitude keeps window tests exact.
  const sign: number = a.numerator > 0n ? 1 : -1;
  const twice: IMotionKeyFraction = scaleMotionKeyFraction(a, 2n);
  function compare(time: IMotionKeyFraction): number {
    const reduced: IMotionKeyFraction = addMotionKeyFractions(
      multiplyMotionKeyFractions(twice, time),
      b,
    );
    return reduced.numerator >= 0n
      ? sign
      : sign *
          compareMotionKeyFractions(discriminant, multiplyMotionKeyFractions(reduced, reduced));
  }
  if (compare(begin) >= 0) return undefined;
  const closing: number = compare(close);
  if (closing < 0 || (closing === 0 && !includeEnd)) return undefined;
  if (closing === 0) return { type: "entry", bracket: { start: end, end } };

  // Press et al., Numerical Recipes §5.6, chooses q without subtracting
  // near-equal terms. Use the estimate only to seed the exact comparison.
  const scale: IMotionKeyFraction = maxMotionKeyFraction(
    absMotionKeyFraction(a),
    maxMotionKeyFraction(absMotionKeyFraction(b), absMotionKeyFraction(c)),
  );
  const linear: number = roundMotionKeyFraction(
    divideMotionKeyFractions(b, scale),
  );
  const radical: number = sqrtMotionKeyFraction(
    divideMotionKeyFractions(
      discriminant,
      multiplyMotionKeyFractions(scale, scale),
    ),
    0,
  );
  const q: number = -(linear + (b.numerator >= 0n ? radical : -radical)) / 2;
  const estimate: number =
    b.numerator >= 0n
      ? q / roundMotionKeyFraction(divideMotionKeyFractions(a, scale))
      : roundMotionKeyFraction(divideMotionKeyFractions(c, scale)) / q;
  const bracket: IAutoMovieMotionInterval = bracketPlaneRoot(
    compare,
    estimate,
    start,
    end,
  );
  return { type: "entry", bracket };
}
