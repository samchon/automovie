import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * What a bend branch's candidates share: the lower joint's angles and their
 * overshoot.
 */
export interface IMid {
  joint: IAutoMovieJointPose;
  overshoot: number;
}
