import type { IAutoMovieBone, IAutoMovieSkeleton } from "@automovie/interface";

/**
 * List the joints from `base` out to `end`, both included.
 *
 * @returns Null when `end` is no joint of the rig or `base` does not carry it.
 */
export function listChainJoints(
  skeleton: Pick<IAutoMovieSkeleton, "bones">,
  base: IAutoMovieBone["bone"],
  end: IAutoMovieBone["bone"],
): IAutoMovieBone[] | null {
  const chain: IAutoMovieBone[] = [];
  let name: IAutoMovieBone["parent"] = end;
  // A chain longer than the rig means that the parents form a cycle.
  while (name !== null && chain.length < skeleton.bones.length) {
    const wanted: IAutoMovieBone["bone"] = name;
    const joint: IAutoMovieBone | undefined = skeleton.bones.find(
      (item) => item.bone === wanted,
    );
    if (joint === undefined) return null;
    chain.unshift(joint);
    if (joint.bone === base) return chain;
    name = joint.parent;
  }
  return null;
}
