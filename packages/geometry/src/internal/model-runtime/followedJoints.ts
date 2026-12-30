import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { IModelInput } from "./IModelInput";
import { readTie } from "./readTie";

/**
 * The joints that a pose of a model sets from others.
 *
 * @param rigged Every name of a coordinate that is no joint of this model itself.
 */
export function followedJoints(
  { rig }: Pick<IModelInput, "rig">, rigged: ReadonlySet<string>,
): ReadonlyMap<string, IJointLaw | undefined> {
  const followers: Map<string, IJointLaw | undefined> = new Map();
  for (const coupling of rig?.couplings ?? []) {
    const tie = readTie(coupling);
    if (tie && !followers.has(tie.follower) &&
        ![tie.follower, ...tie.leaders].some((id) => rigged.has(id)))
      followers.set(tie.follower, tie.law);
  }
  return followers;
}
