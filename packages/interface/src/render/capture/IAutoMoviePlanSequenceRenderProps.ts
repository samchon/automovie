import type { IAutoMovieRenderSpec } from "../../cinematics/IAutoMovieRenderSpec";
import type { IAutoMovieProductionReader } from "../../film";

/**
 * Render one retained edit.
 *
 * Resolve its schedule through the compiler. Refuse an empty schedule,
 * a different target or a frame rate inconsistent with the edit.
 */
export interface IAutoMoviePlanSequenceRenderProps {
  /** Retained edit shared with the companion sidecars. */
  readonly production: IAutoMovieProductionReader;

  /** Render parameters whose target must equal production.sequenceId. */
  spec: IAutoMovieRenderSpec;

  /**
   * Frame directory override; omitted uses frames/<sanitized sequence id>. No
   * directory is created by planning.
   */
  frameDir?: string;

  /**
   * Encoded output path override; omitted uses <sanitized sequence id>.mp4.
   * Planning writes no file.
   */
  outputPath?: string;
}
