import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";

/**
 * Swap anatomical left and right counterparts for a skin joint identifier.
 * Skeleton joints are read from `HUMAN_JOINT_TABLE`; non-skeleton helpers
 * (such as tongue margins) fall back to their side prefix.
 */
export function swapSkinJointSide(
  joint: string,
): string {
  const record = HUMAN_JOINT_TABLE.get(joint);
  if (record !== undefined) return record.mirror;
  if (joint.startsWith("left"))
    return `right${joint.slice(4)}`;
  if (joint.startsWith("right"))
    return `left${joint.slice(5)}`;
  return joint;
}
