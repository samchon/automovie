import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import { listLinkParents } from "../skin-rig/listLinkParents";

/**
 * Read which share of each vertex of a skin moves with a bone.
 *
 * It is the weight of the bone and of all that it carries, whatever their names.
 *
 * @param skin Prepared skin.
 * @param bone Bone that is followed.
 * @returns Share by vertex, zero to one. A mesh without weights moves with every bone.
 */
export function rideHumanBone(
  { bodyMesh, model }: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "model">,
  bone: string,
): (vertex: number) => number {
  const skin: IAutoMovieMeshSkin | null | undefined = bodyMesh.skin;
  if (!skin) return (): number => 1;
  const parents: ReadonlyMap<string, string | null> = listLinkParents(
    model.rig!.rig,
  );
  const rides: boolean[] = skin.joints.map((joint: string): boolean => {
    let at: string | null | undefined = joint;
    while (at && at !== bone) at = parents.get(at);
    return at === bone;
  });
  const { boneIndices, weights, influences = 4 }: IAutoMovieMeshSkin = skin;
  return (vertex: number): number => {
    let share: number = 0;
    for (
      let at: number = influences *
      vertex;
      at < influences * (vertex +
      1);
      ++at
    )
      if (rides[boneIndices[at]!]) share += weights[at]!;
    return Math.min(1, share);
  };
}
