import type { IAutoMovieProductionReader } from "../../film";
import type { IAutoMovieScript } from "../../harness/IAutoMovieScript";

/**
 * Screenplay captions for one retained edit.
 *
 * Group consecutive scheduled frames by dominant beat. Preserve absent captions
 * and scene slugs.
 */
export interface IAutoMoviePlanCaptionSidecarProps {
  /** The script whose screenplay tree carries captions and scene slugs. */
  script: IAutoMovieScript;

  /** Source of the schedule and dominant occurrence ids used by the render. */
  readonly production: IAutoMovieProductionReader;
}
