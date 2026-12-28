import { scaled } from "../authored-measures/scaled";
import type { IStandingBodies } from "./IStandingBodies";

/**
 * Lay the axis of a hinge level and square to a bearing.
 *
 * A positive turn takes what reaches out along the bearing down, and what stands upright out
 * along the bearing.
 *
 * @param bearing Degrees round the upright from `+Z` toward `+X`.
 */
export function droopingAxis(
  bearing: IStandingBodies.Measure,
): IStandingBodies.Turn {
  const sine: IStandingBodies.Measure = {
    function: "sin",
    of: scaled(0.5, bearing),
  };
  const cosine: IStandingBodies.Measure = {
    function: "cos",
    of: scaled(0.5, bearing),
  };
  return [
    scaled(-Math.SQRT1_2, sine),
    scaled(Math.SQRT1_2, sine),
    scaled(-Math.SQRT1_2, cosine),
    scaled(Math.SQRT1_2, cosine),
  ];
}
