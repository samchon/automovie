import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Place of a limb at which its middle has a height, the inverse of `frameHumanLimb`.
 *
 * That middle is straight up to the half of the first bone and from the half of the last one.
 * Between two halves it is a parabola that rounds the joint, so beside a joint whose bones
 * differ in length a place does not share the bone in the proportion of the heights.
 *
 * @param joints At least two joints of the limb. Their heights all rise or all fall.
 * @param height On the scale of the joints. Beyond an end the end bone goes on.
 * @returns Place counted in bones from the first joint, or `null` where the limb turns back or lies level.
 */
export function placeHumanHeight(
  joints: readonly AutoMovieVector3Tuple[],
  height: number,
): number | null {
  const rises: number[] = joints.slice(1).map(
    (joint, i) => joint[1] - joints[i]![1],
  );
  const direction: number = Math.sign(rises[0]!);
  if (direction === 0 || rises.some((rise) => Math.sign(rise) !== direction))
    return null;
  const middle = (bone: number): number => (joints[bone]![1] +
    joints[bone +
    1]![1]) /
    2;
  const last: number = rises.length - 1;
  let bone: number = 0;
  while (bone < last && (height - middle(bone + 1)) * rises[bone]! > 0) ++bone;
  // Counted from the half of the bone, in lengths of the bone.
  const way: number = (height - middle(bone)) / rises[bone]!;
  if (way <= 0 || bone === last) return bone + 0.5 + way;
  return bone +
    0.5 +
    2 * way / (1 +
    Math.sqrt(1 + 2 * (rises[bone + 1]! / rises[bone]! - 1) * way));
}
