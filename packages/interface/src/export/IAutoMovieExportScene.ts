import type { IAutoMovieExportEvaluation } from "./IAutoMovieExportEvaluation";
import type { IAutoMovieExportOptions } from "./IAutoMovieExportOptions";

/** A staged scene with its visible placements, cameras and lighting. */
export interface IAutoMovieExportScene extends IAutoMovieExportOptions {
  /** Subject kind. */
  readonly type: "scene";

  /** Staged scene ID. */
  readonly scene: string;

  /**
   * Delivery aspect ratio, width divided by height. Required for a camera.
   *
   * @exclusiveMinimum 0
   */
  readonly aspectRatio?: number;

  /** Active camera ID, defaulting to the first staged camera. */
  readonly camera?: string;

  /** Scene-local playback. */
  readonly evaluation: IAutoMovieExportEvaluation;
}
