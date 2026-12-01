import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieJointConstraint, IAutoMovieJointPose } from "@automovie/interface";
import type { IHumanArmReachJointsAxisRanges } from "./IHumanArmReachJointsAxisRanges";

/*
 * A chart read at each angle's full-turn alias nearest its axis's range, as
 * the rig reads a chart (`nearestAngleAlias`).
 * Parameter ranges: The axes' ranges; null for an immobile joint.
 * Returns: The reader of the angles at those aliases, at the chart's angles,
 * degrees.
 */
export function prepareHumanArmReachJointsAliased(
  ranges: IHumanArmReachJointsAxisRanges | null,
): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
  const flexion: IAutoMovieJointConstraint["flexion"] = ranges?.flexion ?? null;
  const abduction: IAutoMovieJointConstraint["abduction"] =
    ranges?.abduction ?? null;
  const twist: IAutoMovieJointConstraint["twist"] = ranges?.twist ?? null;
  return (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({
    ...joint,
    flexion: AutoMovieEngineMath.nearestAngleAlias(joint.flexion ?? 0, flexion),
    abduction: AutoMovieEngineMath.nearestAngleAlias(
      joint.abduction ?? 0,
      abduction,
    ),
    twist: AutoMovieEngineMath.nearestAngleAlias(joint.twist ?? 0, twist),
  });
}
