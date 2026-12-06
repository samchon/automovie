import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import {
  AutoMovieEngineBoneIndex,
} from "../../kinematics/AutoMovieEngineBoneIndex";

/**
 * One boundary sample's resolved bones by bone index; the boundary admission
 * has already refused a repeated or missing bone.
 */
export function softBodyBonesByIndex(
  bones: readonly IAutoMovieResolvedBone[],
): IAutoMovieResolvedBones {
  const indexed: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const bone of bones) indexed[AutoMovieEngineBoneIndex[bone.bone]] = bone;
  return indexed;
}
