import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * The lean and the length of a bar of the median plane from how far its far end lies above
 * and ahead of its near one.
 *
 * A bar whose rise is an expression may not point straight down.
 *
 * @returns `lean` in degrees from straight up toward the front: 90 points ahead, 180 hangs
 *   down and -90 or 270 points back; `length` in the unit of the two offsets.
 */
export function barTowards(
  rise: IStandingBodies.Measure,
  ahead: IStandingBodies.Measure,
): Readonly<Record<"lean" | "length", IStandingBodies.Measure>> {
  const length: IStandingBodies.Measure = M.root(
    M.plus(M.times(rise, rise), M.times(ahead, ahead)),
  );
  if (rise === 0 && typeof ahead === "number")
    return { lean: ahead < 0 ? -90 : 90, length };
  if (rise !== 0 && typeof rise === "number") {
    const slope: IStandingBodies.Measure = M.arctangent(M.over(ahead, rise));
    return { lean: rise > 0 ? slope : M.plus(180, slope), length };
  }
  // Which side of level it points is unknown here, so the tangent is that of half the lean.
  return {
    lean: M.times(2, M.arctangent(M.over(ahead, M.plus(length, rise)))),
    length,
  };
}
