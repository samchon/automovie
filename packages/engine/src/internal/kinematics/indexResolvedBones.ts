import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";

/**
 * Resolved bones by their fixed index; the last record of a bone wins.
 */
export function indexResolvedBones(
  list: readonly IAutoMovieResolvedBone[],
): IAutoMovieResolvedBones {
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const bone of list) bones[AutoMovieEngineBoneIndex[bone.bone]] = bone;
  return bones;
}
