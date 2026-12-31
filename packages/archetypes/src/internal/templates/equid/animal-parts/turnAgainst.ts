import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { turnedFrame } from "../part-templates/turnedFrame";

/**
 * The model's axes in a bone of the median plane at rest.
 *
 * @param lean Degrees of the bone from straight up toward the front.
 */
export function turnAgainst(
  lean: IStandingBodies.Measure,
): IStandingBodies.ITurns {
  return turnedFrame("x", MEASURE.times(-1, lean));
}
