import { AutoMovieGeometryRigPoseOperations as RigPose } from "@automovie/geometry";
import type { IAutoMovieRigPose } from "@automovie/interface";

import { AutoMovieHumanoidBoneParents } from "../../kinematics/skeleton/AutoMovieHumanoidBoneParents";

/** Keep the played values in link order. Inverting a frame can pick another
 * branch of a turn. The posing rig supplies coupled axes from their leaders. */
export function readHumanTouchValues(
  rig: RigPose.INumberedRig, values: ArrayLike<number>, given: ReadonlySet<string>,
): readonly IAutoMovieRigPose.IValue[] {
  const followers: ReadonlySet<number> = new Set(RigPose.listRigFollowers(rig, new Set<number>()).filter((one) => one >= 0));
  const selected: IAutoMovieRigPose.IValue[] = [];
  for (const { id, first, count } of rig.links) {
    if (!given.has(id) || !(id in AutoMovieHumanoidBoneParents)) continue;
    for (let i = first; i < first + count; ++i) {
      if (followers.has(i)) continue;
      const { of, axis } = rig.coordinates[i]!;
      selected.push({ coordinate: { of, ...(axis !== null && { axis }) }, value: values[i]! });
    }
  }
  return selected;
}
