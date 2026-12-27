import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ReportDamage } from "./ReportDamage";
import { checkAttitude } from "./checkAttitude";
import { pointsAt } from "./pointsAt";

const WIDTHS: Readonly<Record<IAutoMovieStagedCurve["kind"], number>> = {
  scalar: 1,
  place: 3,
  attitude: 4,
};

/**
 * Test the lengths and the times of one curve, its passes, and the lengths of its quaternions.
 *
 * A knot inside a cubic between two knots of length 1 may lie off the unit sphere as far as `leavesSphere` tells.
 */
export function checkCurve(
  curve: IAutoMovieStagedCurve,
  segments: readonly (string | number)[],
  report: ReportDamage,
): void {
  const { width, times, coefficients, repeats } = curve;
  const pieces: number = times.length - 1;
  if (width !== WIDTHS[curve.kind])
    return report([...segments, "width"], width, `${WIDTHS[curve.kind]} for a curve of the kind ${curve.kind}`);
  if (pieces < 1)
    return report([...segments, "times"], times.length, "At least two times");
  if (coefficients.length !== 4 * width * pieces)
    return report([...segments, "coefficients"], coefficients.length, `${4 * width * pieces} numbers for ${pieces} pieces of width ${width}`);
  for (let i: number = 0; i < times.length; ++i)
    if (!Number.isFinite(times[i]!))
      return report([...segments, "times", i], times[i]!, "A finite second");
  const rising: number = times.findIndex(
    (second, index) => index > 0 && (times[index - 1]! < second) === false,
  );
  if (rising > 0)
    return report([...segments, "times", rising], times[rising]!, `A second behind ${times[rising - 1]!}`);
  for (let i: number = 0; i < coefficients.length; ++i)
    if (!Number.isFinite(coefficients[i]!))
      return report([...segments, "coefficients", i], coefficients[i]!, "A finite coefficient");
  if (repeats) {
    const { count, rise } = repeats;
    if (!pointsAt(count - 2, Infinity))
      return report([...segments, "repeats", "count"], count, "A whole number from 2 on");
    if (rise.length !== width)
      return report([...segments, "repeats", "rise"], rise.length, `${width} numbers, one for each component`);
    for (let i: number = 0; i < rise.length; ++i)
      if (!Number.isFinite(rise[i]!))
        return report([...segments, "repeats", "rise", i], rise[i]!, "A finite rise");
    // A rise of the four numbers of an attitude is no turn.
    const turned: number = curve.kind === "attitude"
      ? rise.findIndex((one) => one !== 0)
      : -1;
    if (turned >= 0)
      return report([...segments, "repeats", "rise", turned], rise[turned]!, "0 for an attitude");
  }
  if (curve.kind !== "attitude") return;
  const fault = checkAttitude(curve);
  if (fault === null) return;
  const { UNIT, MIDDLE } = checkAttitude;
  report(
    [...segments, "coefficients", 16 * fault.piece],
    fault.found,
    `A quaternion of length 1 within ${UNIT} at both ends of the piece, or as near to it as the chord between the next knots of that length, and of at least ${MIDDLE} in its middle`,
    fault.found === null ? "undecided" : "damaged",
  );
}
