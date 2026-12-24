import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointFollow,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/**
 * The stated follows that a skeleton can carry out. One whose three joints are
 * not parent, child and grandchild has no segment to read and is left out.
 */
export function listJointFollows({
  bones,
  follows,
}: Pick<IAutoMovieSkeleton, "bones" | "follows">): IAutoMovieJointFollow[] {
  const parents: ReadonlyMap<
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone | null
  > = new Map(bones.map(({ bone, parent }) => [bone, parent]));
  return (follows ?? []).filter(
    ({ bone, of, toward }: IAutoMovieJointFollow): boolean =>
      parents.has(bone) &&
      parents.get(of) === bone &&
      parents.get(toward) === of,
  );
}
