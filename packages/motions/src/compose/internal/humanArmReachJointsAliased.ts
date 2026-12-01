import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieJointConstraint, IAutoMovieJointPose } from "@automovie/interface";
import type { IHumanArmReachJointsAxisRanges } from "./IHumanArmReachJointsAxisRanges";

/*
 * A chart read at each angle's full-turn alias nearest its axis's range, as
 * the rig reads a chart (`nearestAngleAlias`).
 * Parameter joint: The chart's angles, degrees.
 * Parameter ranges: The axes' ranges; null for an immobile joint.
 * Returns: The angles at those aliases.
 */
export function humanArmReachJointsAliased(
  joint: IAutoMovieJointPose,
  ranges: IHumanArmReachJointsAxisRanges | null,
): IAutoMovieJointPose {
  function near(value: IAutoMovieJointPose["flexion"] | undefined, range: IAutoMovieJointConstraint["flexion"] | undefined): number {
    return AutoMovieEngineMath.nearestAngleAlias(value ?? 0, range ?? null);
  }
  return {
    ...joint,
    flexion: near(joint.flexion, ranges?.flexion),
    abduction: near(joint.abduction, ranges?.abduction),
    twist: near(joint.twist, ranges?.twist),
  };
}
