import { MEASURE } from "../authored-measures/MEASURE";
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
  const [sine, cosine] = [MEASURE.sine(lean), MEASURE.cosine(lean)];
  return [
    x,
    MEASURE.plus(MEASURE.times(y, cosine), MEASURE.times(z, sine)),
    MEASURE.less(MEASURE.times(z, cosine), MEASURE.times(y, sine)),
  ];
}
