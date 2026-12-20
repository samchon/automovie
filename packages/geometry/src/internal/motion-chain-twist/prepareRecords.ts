import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IRecords } from "./IRecords";

/**
 * Prepare the reading of a fitted pose's chain records.
 */
export function prepareRecords(
  chain: IAutoMovieFitChainToTargetProps["chain"],
): (pose: IAutoMoviePose) => IRecords {
  const {
    lower: lowerBone,
    effector: effectorBone,
  }: IAutoMovieFitChainToTargetProps["chain"] = chain;
  return (pose: IAutoMoviePose): IRecords => {
    const others: IAutoMovieJointPose[] = [];
    let first: IAutoMovieJointPose | undefined;
    let lower: IAutoMovieJointPose | undefined;
    let effector: IAutoMovieJointPose | undefined;
    for (const joint of pose.joints) {
      if (joint.bone === lowerBone) {
        if (first === undefined) first = joint;
        lower = joint;
        continue;
      }
      if (joint.bone === effectorBone) effector = joint;
      others.push(joint);
    }
    return { others, first, lower, effector };
  };
}
