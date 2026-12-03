import type { IAutoMovieCameraInspection } from "./IAutoMovieCameraInspection";

/** Occlusion measured over isolated pixels. */
export interface IAutoMovieCameraInspectionMeasuredOcclusion {
  /** The measured grade. */
  status: "measured" | "within-limit" | "above-limit";

  /** The isolated and visible pixel counts. */
  pixels: IAutoMovieCameraInspection.IPixels;

  /** Visible share of the isolated pixels. */
  ratio: number;
}
