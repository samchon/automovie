import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IValues } from "./IValues";

/*
 * One bone's two clamp forms.
 */
export interface IPair {
  /*
   * The record clamp.
   */
  joint: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;

  /*
   * The angle-taking form.
   */
  values: IValues;
}
