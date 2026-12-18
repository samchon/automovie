import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IMeetingPoseJoint } from "./IMeetingPoseJoint";

/** Two joints kept together. */
export interface IMeetingPoseContact {
  readonly a: IMeetingPoseJoint;
  readonly b: IMeetingPoseJoint;

  /** First joint minus second, metres; the key pose's own when absent. */
  readonly offset?: IAutoMovieVector3;
}
