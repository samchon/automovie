import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * The lean and the length of a bar of the median plane from how far its far end lies above
 * and ahead of its near one.
 *
 * @returns `lean` in degrees from straight up toward the front: 90 points ahead, 180 hangs
 *   down and -90 or 270 points back; `length` in the unit of the two offsets.
 */
export function barTowards(
  rise: number,
  ahead: number,
): { readonly lean: IStandingBodies.Measure; readonly length: number } {
  const length: number = Math.sqrt(rise * rise + ahead * ahead);
  if (rise === 0) return { lean: ahead < 0 ? -90 : 90, length };
  const slope: IStandingBodies.Measure = M.arctangent(ahead / rise);
  return { lean: rise > 0 ? slope : M.plus(180, slope), length };
}
