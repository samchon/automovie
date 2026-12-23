import type { IAutoMovieDeliveryCrop } from "../../cinematics/IAutoMovieDeliveryCrop";
import type { IAutoMovieProductionReader } from "../../film";

/**
 * Projected joints for one retained edit.
 *
 * Preserve one row per scheduled frame. Use the resolved camera and the
 * performance at the same source instant.
 *
 * @todo Waits for the engine to read every joint and named frame of any rig.
 *   Then their projected positions replace the human keypoints here.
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
