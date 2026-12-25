import type { IAutoMovieDeliveryCrop } from "../../cinematics/IAutoMovieDeliveryCrop";
import type { IAutoMovieProductionReader } from "../../film";

/**
 * Projected joints for one retained edit.
 *
 * One row stands for each scheduled frame, with the resolved camera and the
 * bodies at the same source instant.
 */
export interface IAutoMoviePlanPoseKeypointSidecarProps {
  /** Source of the schedule and retained frame reads used by the render. */
  readonly production: IAutoMovieProductionReader;

  /**
   * Normalized delivery crop the keypoints are expressed in; the whole frame
   * when omitted.
   */
  crop?: IAutoMovieDeliveryCrop;
}
