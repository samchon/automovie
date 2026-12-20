import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IArticulation } from "./prepare-chain-fit/IArticulation";

/**
 * A pose's last record of each of the chain's two bones, or null angles where
 * it has none.
 */
export function lastChainJoints(
  pose: IAutoMoviePose,
  chain: IAutoMovieFitChainToTargetProps["chain"],
): IArticulation {
  let upper: IAutoMovieJointPose = {
    bone: chain.upper,
    flexion: null,
    abduction: null,
    twist: null,
  };
  let lower: IAutoMovieJointPose = {
    bone: chain.lower,
    flexion: null,
    abduction: null,
    twist: null,
  };
  for (const joint of pose.joints)
    if (joint.bone === chain.upper) upper = joint;
    else if (joint.bone === chain.lower) lower = joint;
  return { upper, lower };
}
