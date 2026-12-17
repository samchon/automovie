import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * One joint's clamp by the rig's ranges.
 */
export type HumanArmReachJointsClamp = (
  joint: IAutoMovieJointPose,
) => IAutoMovieJointPose;
