import { AutoMovieEngineText } from "@automovie/engine";
import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { compareTotalQuaternion } from "../../total-order/compareTotalQuaternion";
import { compareTotalVector3 } from "../../total-order/compareTotalVector3";

/**
 * Two placed colliders in total order: the bone's name by UTF-16 code units,
 * then the segment's world position and rotation.
 * Parameter a: The first collider.
 * Parameter b: The second collider.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where they are placed
 *   alike.
 */
export function compareHumanColliderPlaced(
  a: IAutoMovieMotionHumanColliders.IPlaced,
  b: IAutoMovieMotionHumanColliders.IPlaced,
): number {
  return (
    Math.sign(AutoMovieEngineText.compareCodeUnits(a.bone, b.bone)) ||
    compareTotalVector3(a.pose.position, b.pose.position) ||
    compareTotalQuaternion(a.pose.rotation, b.pose.rotation)
  );
}
