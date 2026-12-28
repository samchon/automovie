import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * An offset along the model's axes, told in the axes of a bone of the median plane at rest.
 *
 * @param lean Degrees of the bone from straight up toward the front.
 */
export function pointAgainst(
  lean: IStandingBodies.Measure,
  [x, y, z]: IStandingBodies.Point,
): IStandingBodies.Point {
  const [sine, cosine] = [M.sine(lean), M.cosine(lean)];
  return [
    x,
    M.plus(M.times(y, cosine), M.times(z, sine)),
    M.less(M.times(z, cosine), M.times(y, sine)),
  ];
}
