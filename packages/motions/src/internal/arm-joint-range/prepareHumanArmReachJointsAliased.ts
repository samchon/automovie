import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IHumanArmReachJointsAxisRanges } from "./IHumanArmReachJointsAxisRanges";

/**
 * A chart read at each angle's full-turn alias nearest its axis's range, as
 * the rig reads a chart (`nearestAngleAlias`).
 * Parameter ranges: The axes' ranges; null for an immobile joint.
 * Returns: The reader of the angles at those aliases, at the chart's angles,
 * degrees.
 */
export function prepareHumanArmReachJointsAliased(
  ranges: IHumanArmReachJointsAxisRanges | null,
): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
  const flexion = AutoMovieEngineMath.prepareNearestAngleAlias(
    ranges?.flexion ?? null,
  );
  const abduction = AutoMovieEngineMath.prepareNearestAngleAlias(
    ranges?.abduction ?? null,
  );
  const twist = AutoMovieEngineMath.prepareNearestAngleAlias(
    ranges?.twist ?? null,
  );
  return (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({
    ...joint,
    flexion: flexion(joint.flexion ?? 0),
    abduction: abduction(joint.abduction ?? 0),
    twist: twist(joint.twist ?? 0),
  });
}
