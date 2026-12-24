import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

/**
 * Prepare the lowest height of a body's measured solids.
 *
 * @param bears Whether the solids of a bone count.
 * @returns A reader of the height for one root and pose, or `undefined` where no solid counts.
 */
export function prepareFloorLowest(
  rig: IRig, bears: (bone: Bone) => boolean,
): ((root: Frame, bones: Bones) => number) | undefined {
  const solids = ((rig.geometry ?? rig.segments ?? rig.profile)?.segments ?? []).flatMap(
    (segment) =>
      bears(segment.bone as Bone)
        ? segment.shapes.map((shape) => ({
            index: Index[segment.bone as Bone],
            lowest: Physics.preparePhysicalShapeBoundsLowest(shape),
          }))
        : [],
  );
  if (!solids.length) return undefined;
  return (root: Frame, bones: Bones): number => {
    const world = Rigid.prepareCompose(root);
    let low: number = Infinity;
    for (const { index, lowest } of solids) {
      const bone = bones[index];
      if (bone) low = Math.min(low, lowest(world(Rigid.bone(bone))));
    }
    return low;
  };
}
