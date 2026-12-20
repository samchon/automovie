import type { IAutoMovieCameraInspection } from "./IAutoMovieCameraInspection";

/** Occlusion measured over isolated pixels. */
export interface IAutoMovieCameraInspectionMeasuredOcclusion {
  /** The measured grade. */
  status: "measured" | "within-limit" | "above-limit";

  /** The isolated and visible pixel counts. */
  pixels: IAutoMovieCameraInspection.IPixels;

  /**
   * Occluded fraction of the isolated pixels. Zero isolated pixels have no measured ratio.
   *
   * @minimum 0
   * @maximum 1
   */
  ratio: number;
}
