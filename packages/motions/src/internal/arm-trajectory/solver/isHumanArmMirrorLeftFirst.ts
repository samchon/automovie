
import type { IProblem as IHumanArmTrajectoryProblem } from "../human-arm-trajectory/IProblem";

/**
 * An arms' trajectory problem (`HumanArmTrajectory.IProblem`) read in the
 * mirror image of its world, so that of a problem and its mirror image one is
 * solved and the other is its mirror to the bit.
 *
 * Whether the problem is solved in the mirror image of its world: when its
 * first arm is the left. The mirror takes every arm to the other side in
 * order, so of a problem and its mirror image exactly one begins with the
 * right arm, and that one is solved; the other is its mirror. A left arm
 * alone and a pair listed left first are solved as their mirrors, so mirrored
 * scenes give mirrored paths to the bit.
 * Parameter problem: The problem.
 * Returns: Whether its first arm is the left.
 */
export function isHumanArmMirrorLeftFirst(
  problem: IHumanArmTrajectoryProblem,
): boolean {
  return problem.arms[0]!.side === "left";
}
