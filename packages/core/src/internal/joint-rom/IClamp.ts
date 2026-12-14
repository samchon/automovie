import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IOwnedJointClamp } from "./IOwnedJointClamp";

export type IClamp = {
  (joint: IAutoMovieJointPose): IAutoMovieJointPose;
  /*
   * Set only by this owner's factories; carries the source constraint.
   */
  readonly owned?: IOwnedJointClamp;
};
