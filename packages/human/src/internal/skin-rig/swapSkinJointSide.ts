/**
 * Swap anatomical left and right prefixes on a skin joint identifier.
 * Axial joints (`hips`, `spine`, `chest`, `upperChest`, `neck`, `head`, `jaw`)
 * map to themselves.
 */
export function swapSkinJointSide(
  joint: string,
): string {
  if (joint.startsWith("left"))
    return `right${joint.slice(4)}`;
  if (joint.startsWith("right"))
    return `left${joint.slice(5)}`;
  return joint;
}
