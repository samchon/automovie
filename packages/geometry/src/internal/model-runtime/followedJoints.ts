import type { IModelInput } from "./IModelInput";
import { readTie } from "./readTie";

/**
 * The joints that a pose of a model sets from others.
 *
 * @param rigged Every name of a coordinate that is no joint of this model itself.
 */
export function followedJoints(
  { rig }: Pick<IModelInput, "rig">, rigged: ReadonlySet<string>,
): ReadonlySet<string> {
  return new Set(
    (rig?.couplings ?? []).flatMap((coupling): string[] => {
      const tie = readTie(coupling);
      return tie && ![tie.follower, ...tie.leaders].some((id) => rigged.has(id))
        ? [tie.follower]
        : [];
    }),
  );
}
