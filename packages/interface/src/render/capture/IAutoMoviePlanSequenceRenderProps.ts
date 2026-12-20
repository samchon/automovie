import type { IAutoMovieRenderSpec } from "../../cinematics/IAutoMovieRenderSpec";
import type { IAutoMovieSequenceDisplay } from "../../cinematics/IAutoMovieSequenceDisplay";
import type { IAutoMovieShotDisplay } from "../../cinematics/IAutoMovieShotDisplay";

/**
 * Committed editorial sequence plus output rendering clock and paths.
 * planSequenceRender requires spec.target to match sequence.id and refuses a
 * zero-frame schedule. The engine owns trim/transition admission; omitted paths
 * derive from the sanitized sequence id as frames/<stem> and <stem>.mp4.
 */
export interface IAutoMoviePlanSequenceRenderProps {
  /** Sequence being rendered. */
  sequence: IAutoMovieSequenceDisplay;

  /** Committed shots referenced by the sequence. */
  shots: IAutoMovieShotDisplay[];

  /** Render parameters whose `target` must equal `sequence.id`. */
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
