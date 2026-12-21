import { humanMonotoneCubicPrepareInterpolate } from "../loft-curves/monotone-cubic/humanMonotoneCubicPrepareInterpolate";
import type { IHumanCage } from "./IHumanCage";

/**
 * The buttock tape is the seat extremum. Carry each fitted phase through
 * the high hip to the waist without introducing a second crest above the
 * seat. Interpolate transverse coordinates only, in calibration mm.
 */
export function shapeHumanCageHip(
  { rows, middle }: NonNullable<IHumanCage["hip"]>,
  controls: number[],
): void {
  const last = rows.length - 1;
  for (let i = 0; i < rows[0]!.length; ++i) {
    const seat = 3 * rows[0]![i]!;
    const hip = 3 * rows[middle]![i]!;
    const waist = 3 * rows[last]![i]!;
    for (const axis of [0, 2]) {
      const at = humanMonotoneCubicPrepareInterpolate([
        [controls[seat + 1]!, controls[seat + axis]!],
        [controls[hip + 1]!, controls[hip + axis]!],
        [controls[waist + 1]!, controls[waist + axis]!],
      ]);
      for (let r = 1; r < last; ++r) {
        if (r === middle) continue;
        const p = 3 * rows[r]![i]!;
        controls[p + axis] = at(controls[p + 1]!);
      }
    }
  }
}
