import type { IAutoMovieJointPose } from "@automovie/interface";

type JointOrder = (
  joints: readonly IAutoMovieJointPose[],
) => readonly IAutoMovieJointPose[];

export type { JointOrder as HumanLimbJointOrder };
