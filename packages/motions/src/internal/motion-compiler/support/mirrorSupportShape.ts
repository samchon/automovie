import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { ISupportShape } from "./ISupportShape";
import type { SupportJointAngles } from "./SupportJointAngles";

/**
 * Reflect a shape through the body's midplane.
 *
 * A limb's angles pass to the other side unchanged, since clinical angles are
 * outward on both. A bone of the trunk keeps its flexion and reverses its side
 * bend and its turn.
 */
export function mirrorSupportShape(shape: ISupportShape): ISupportShape {
  const joints: SupportJointAngles = {};
  for (const [name, angles] of Object.entries(shape.joints)) {
    const other: AutoMovieHumanoidBone = otherSide(
      name as AutoMovieHumanoidBone,
    );
    joints[other] =
      other === name
        ? [
            angles[0],
            angles[1] === undefined ? undefined : -angles[1],
            angles[2] === undefined ? undefined : -angles[2],
          ]
        : angles;
  }
  return {
    ...shape,
    roll: -shape.roll,
    yaw: -shape.yaw,
    joints,
    ...(shape.upright === undefined
      ? {}
      : { upright: otherSide(shape.upright) }),
  };
}

/** The same bone on the other side; a bone of the midline is its own. */
function otherSide(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone {
  if (bone.startsWith("left"))
    return `right${bone.slice(4)}` as AutoMovieHumanoidBone;
  if (bone.startsWith("right"))
    return `left${bone.slice(5)}` as AutoMovieHumanoidBone;
  return bone;
}
