import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  IAutoMovieBone,
  IAutoMovieHelperBone,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMeshSkin,
  IAutoMovieSkinRollHelper,
} from "@automovie/interface";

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
  { bodyMesh, skeleton }: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "skeleton">,
  bone: AutoMovieHumanoidBone,
): (vertex: number) => number {
  const skin: IAutoMovieMeshSkin | null | undefined = bodyMesh.skin;
  if (!skin) return (): number => 1;
  const parents: Map<AutoMovieSkinJoint, AutoMovieSkinJoint | null> = new Map([
    ...skeleton.bones.map(({ bone: name, parent }: IAutoMovieBone) => [name, parent] as const),
    ...(skeleton.helpers ?? []).map(({ bone: name, parent }: IAutoMovieHelperBone) => [name, parent] as const),
    ...(skin.rollHelpers ?? []).map(({ name, parent }: IAutoMovieSkinRollHelper) => [name, parent] as const),
  ]);
  const rides: boolean[] = skin.joints.map((joint: AutoMovieSkinJoint): boolean => {
    let at: AutoMovieSkinJoint | null | undefined = joint;
    while (at && at !== bone) at = parents.get(at);
    return at === bone;
  });
  const { boneIndices, weights, influences = 4 }: IAutoMovieMeshSkin = skin;
  return (vertex: number): number => {
    let share: number = 0;
    for (let at: number = influences * vertex; at < influences * (vertex + 1); ++at)
      if (rides[boneIndices[at]!]) share += weights[at]!;
    return Math.min(1, share);
  };
}
