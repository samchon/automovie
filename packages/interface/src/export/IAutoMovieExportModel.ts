import type { IAutoMovieExportEvaluation } from "./IAutoMovieExportEvaluation";
import type { IAutoMovieExportOptions } from "./IAutoMovieExportOptions";

/** One model in its own frame, independent of any scene placement. */
export interface IAutoMovieExportModel extends IAutoMovieExportOptions {
  /** Subject kind. */
  readonly type: "model";

  /** Model ID in the pinned generation. */
  readonly model: string;

  /** Model-local playback. */
  readonly evaluation: IAutoMovieExportEvaluation;
}
