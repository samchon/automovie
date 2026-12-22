import type { IAutoMovieHumanJointTable, IAutoMovieHumanSharedSkeleton } from "@automovie/interface";

import { humanJointAxes } from "./humanJointAxes";

/**
 * Keep the sourced clinical ranges separate from the preview clamps.
 *
 * These are population reference arcs (Soucie et al. 2011, Haemophilia 17(3),
 * where measured). Neither endpoint establishes drive effort.
 */
export function humanJointTable(
  skeleton: { readonly bones: readonly Pick<IAutoMovieHumanSharedSkeleton.IBone, "bone">[] },
): IAutoMovieHumanJointTable {
  const byBone = humanJointAxes();
  return {
    joints: skeleton.bones.map(
      (bone): IAutoMovieHumanJointTable.IJoint => ({
        bone: bone.bone,
        axes: byBone.get(bone.bone) ?? [],
        couplings: [],
      }),
    ),
  };
}
