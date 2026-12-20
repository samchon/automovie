import type { IAutoMovieSequenceDisplay } from "../../cinematics/IAutoMovieSequenceDisplay";
import type { IAutoMovieShotDisplay } from "../../cinematics/IAutoMovieShotDisplay";
import type { IAutoMovieScript } from "../../harness/IAutoMovieScript";

/**
 * Screenplay caption source and output clock for one sequence.
 * `AutoMovieRenderCaption.planSidecar` resolves the sequence timeline and groups consecutive
 * output frames by live beat; null captions/scene slugs remain absent content
 * rather than synthesized text.
 */
export interface IAutoMoviePlanCaptionSidecarProps {
  /** The script whose screenplay tree carries captions and scene slugs. */
  script: IAutoMovieScript;

  /** The cut being rendered. */
  sequence: IAutoMovieSequenceDisplay;

  /** The shots the cut references, each id at most once. */
  shots: IAutoMovieShotDisplay[];

  /**
   * Output frames per second: the render clock, which may differ from
   * `sequence.fps`.
   */
  fps: number;
}
