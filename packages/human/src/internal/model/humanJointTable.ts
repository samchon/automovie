import type {
  IAutoMovieHumanJointTable,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieJointAxes,
} from "@automovie/interface";

import { humanJointAxes } from "./humanJointAxes";

/**
 * Keep the sourced clinical ranges separate from the preview clamps.
 *
 * These are population reference arcs (Soucie et al. 2011, Haemophilia 17(3),
 * where measured). Neither endpoint establishes drive effort.
 *
 * @param skeleton The body's joints, each with the axes of its own bone if it has them.
 */
export function humanJointTable(
  skeleton: { readonly bones: readonly (Pick<IAutoMovieHumanSharedSkeleton.IBone, "bone"> & { readonly axes?: IAutoMovieJointAxes })[] },
): IAutoMovieHumanJointTable {
  const byBone = humanJointAxes(
    new Map(
      skeleton.bones.flatMap(
        ({ bone, axes }): [string, IAutoMovieJointAxes][] =>
          axes ? [[bone, axes]] : [],
      ),
    ),
  );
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
