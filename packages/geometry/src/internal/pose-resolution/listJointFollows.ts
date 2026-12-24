import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointFollow,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { DEFAULT_HUMANOID_FOLLOWS } from "../humanoid-rom/DEFAULT_HUMANOID_FOLLOWS";

/**
 * The follows a skeleton can carry out, its own or else the humanoid defaults.
 * One whose three joints are not parent, child and grandchild has no segment to
 * read and is left out.
 */
export function listJointFollows({
  bones,
  follows,
}: Pick<IAutoMovieSkeleton, "bones" | "follows">): IAutoMovieJointFollow[] {
  const parents: ReadonlyMap<
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone | null
  > = new Map(bones.map(({ bone, parent }) => [bone, parent]));
  return (follows ?? DEFAULT_HUMANOID_FOLLOWS).filter(
    ({ bone, of, toward }: IAutoMovieJointFollow): boolean =>
      parents.has(bone) &&
      parents.get(of) === bone &&
      parents.get(toward) === of,
  );
}
