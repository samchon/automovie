import { AutoMovieEngineText } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
} from "@automovie/interface";

import type { HumanLimbJointOrder as JointOrder } from "./HumanLimbJointOrder";
import { sortHumanLimbJoints as sorted } from "./sortHumanLimbJoints";

/**
 * Prepare the name order of a rig's own joint records by their ranks, falling
 * back to sorting a list that is not exactly one record per bone: leg fits can
 * append their joints in a different input order at each read.
 */
export function prepareHumanLimbJointOrder(
  bones: readonly AutoMovieHumanoidBone[],
): JointOrder {
  const names: AutoMovieHumanoidBone[] = [...bones].sort(
    AutoMovieEngineText.compareCodeUnits,
  );
  const ranks: ReadonlyMap<AutoMovieHumanoidBone, number> = new Map(
    names.map((bone, rank) => [bone, rank]),
  );
  if (ranks.size !== names.length) return sorted;
  return (joints): readonly IAutoMovieJointPose[] => {
    if (joints.length !== ranks.size) return sorted(joints);
    const ordered: IAutoMovieJointPose[] = [];
    for (const joint of joints) {
      const rank: number | undefined = ranks.get(joint.bone);
      if (rank === undefined || ordered[rank] !== undefined)
        return sorted(joints);
      ordered[rank] = joint;
    }
    return ordered;
  };
}
