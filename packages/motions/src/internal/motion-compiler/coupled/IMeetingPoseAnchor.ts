import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IMeetingPoseJoint } from "./IMeetingPoseJoint";

/** A joint held at a point of the pose's frame. */
export interface IMeetingPoseAnchor extends IMeetingPoseJoint {
  readonly point: IAutoMovieVector3;
}
