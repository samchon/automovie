import type { AutoMovieSkinJoint } from "@automovie/interface";

/**
 * Swap anatomical left and right prefixes on a skin joint identifier.
 * Axial joints (`hips`, `spine`, `chest`, `upperChest`, `neck`, `head`, `jaw`)
 * map to themselves.
 */
export function swapSkinJointSide(
  joint: AutoMovieSkinJoint,
): AutoMovieSkinJoint {
  if (joint.startsWith("left"))
    return `right${joint.slice(4)}` as AutoMovieSkinJoint;
  if (joint.startsWith("right"))
    return `left${joint.slice(5)}` as AutoMovieSkinJoint;
  return joint;
}
