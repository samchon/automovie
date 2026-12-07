import { AutoMovieEngineText } from "@automovie/engine";
import type { IAutoMovieJointPose } from "@automovie/interface";

import { compareAbsentFirst } from "../../total-order/compareAbsentFirst";
import { compareTotalNumber } from "../../total-order/compareTotalNumber";

/**
 * Two joints in total order: the bone's name by UTF-16 code units, then the
 * flexion, abduction and twist, a neutral (null) angle first.
 * Parameter a: The first joint.
 * Parameter b: The second joint.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where they are the same.
 */
export function compareHumanJointPose(
  a: IAutoMovieJointPose,
  b: IAutoMovieJointPose,
): number {
  return (
    Math.sign(AutoMovieEngineText.compareCodeUnits(a.bone, b.bone)) ||
    compareAbsentFirst(a.flexion ?? undefined, b.flexion ?? undefined, compareTotalNumber) ||
    compareAbsentFirst(a.abduction ?? undefined, b.abduction ?? undefined, compareTotalNumber) ||
    compareAbsentFirst(a.twist ?? undefined, b.twist ?? undefined, compareTotalNumber)
  );
}
