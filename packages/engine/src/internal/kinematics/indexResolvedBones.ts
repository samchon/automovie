import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";

/**
 * Resolved bones by their fixed index; the last record of a bone wins.
 */
export function indexResolvedBones(
  list: readonly IAutoMovieResolvedBone[],
): IAutoMovieResolvedBones {
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const bone of list) bones[BONE_INDEX[bone.bone]] = bone;
  return bones;
}
