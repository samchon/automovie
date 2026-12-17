import { compareLexicographic } from "../../total-order/compareLexicographic";
import type { IHumanArmBase } from "../kinematics/IHumanArmBase";
import { compareHumanColliderPlaced } from "./compareHumanColliderPlaced";
import { compareHumanPose } from "./compareHumanPose";

/**
 * Two arm bases in total order: the pose, then the other bodies' placed
 * colliders in their listed order.
 * Parameter a: The first base.
 * Parameter b: The second base.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where they are the same.
 */
export function compareHumanArmBase(
  a: IHumanArmBase,
  b: IHumanArmBase,
): number {
  return (
    compareHumanPose(a.pose, b.pose) ||
    compareLexicographic(a.others, b.others, compareHumanColliderPlaced)
  );
}
