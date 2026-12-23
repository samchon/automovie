import type { IAutoMovieRecoveryCameraMapInput } from "./IAutoMovieRecoveryCameraMapInput";
import type { IAutoMovieRecoveryCameraSceneBudget } from "./IAutoMovieRecoveryCameraSceneBudget";

/**
 * Fixed RGB8 views for building sparse components one view at a time under
 * supplied corrected pinhole calibration. Keep the borrowed rasters unchanged
 * until estimation returns.
 */
export interface IAutoMovieRecoveryCameraSceneInput extends Omit<
  IAutoMovieRecoveryCameraMapInput,
  "schema" | "views" | "budget"
> {
  /** Resident schema for incremental camera-scene estimation. */
  schema: "automovie-recovery-camera-scene-input-v1";

  /**
   * At least two fixed calibrated views with unique IDs, up to the scene's view
   * cap.
   */
  views: IAutoMovieRecoveryCameraMapInput["views"];

  /**
   * Limits for admitted images and per-fit work, plus cumulative registration
   * work and simultaneous linear scalar slots.
   */
  budget: IAutoMovieRecoveryCameraSceneBudget;
}
