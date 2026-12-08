import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { compareLexicographic } from "../../total-order/compareLexicographic";
import { compareTotalNumber } from "../../total-order/compareTotalNumber";

/**
 * Two arms' clinical angles in total order: the upper arm's, the lower arm's,
 * then the hand's, each triple angle by angle.
 * Parameter a: The first arm.
 * Parameter b: The second arm.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where they are the same.
 */
export function compareHumanArmClinical(
  a: IAutoMovieMotionHumanArmClearance.IArm,
  b: IAutoMovieMotionHumanArmClearance.IArm,
): number {
  return (
    compareLexicographic(a.upper, b.upper, compareTotalNumber) ||
    compareLexicographic(a.lower, b.lower, compareTotalNumber) ||
    compareLexicographic(a.hand, b.hand, compareTotalNumber)
  );
}
