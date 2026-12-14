import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * A fitted pose's chain records: every record but the mid bone's, the mid bone's
 * first and last, and the effector's last.
 */
export interface IRecords {
  others: IAutoMovieJointPose[];
  first: IAutoMovieJointPose | undefined;
  lower: IAutoMovieJointPose | undefined;
  effector: IAutoMovieJointPose | undefined;
}
