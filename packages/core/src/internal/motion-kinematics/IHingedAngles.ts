import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * A root rotation's decomposed angles and the overshoot its chart choice scored
 * (NaN where it scored none).
 */
export interface IHingedAngles {
  /**
   * Its clinical angles.
   */
  joint: IAutoMovieJointPose;

  /**
   * The gate's sum of those angles under the root's ungated constraint,
   * degrees; undefined where the chart choice scored none.
   */
  overshoot: number | undefined;
}
