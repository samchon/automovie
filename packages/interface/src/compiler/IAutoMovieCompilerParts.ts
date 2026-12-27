import type { IAutoMovieError } from "../errors/IAutoMovieError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMoviePartModel } from "../part-model/IAutoMoviePartModel";
import type { IAutoMoviePartPerformance } from "../part-model/IAutoMoviePartPerformance";
import type { IAutoMoviePartPlay } from "../part-model/IAutoMoviePartPlay";
import type { IAutoMoviePartPoseRequest } from "../part-model/IAutoMoviePartPoseRequest";
import type { IAutoMoviePartReader } from "../part-model/IAutoMoviePartReader";

/**
 * Compiler service managing registered part-model declarations, pose readers,
 * fixed-root staging playback and appearance projections within one session.
 */
export interface IAutoMovieCompilerParts {
  /**
   * Replace the session's `"part-model"` declaration set while keeping unrelated
   * declaration families intact.
   *
   * Returns the resulting session revision on success, or the resulting revision
   * (or `null` when the session cannot be read) alongside findings on partial failure.
   */
  replace(
    models: readonly IAutoMoviePartModel[],
  ): IAutoMovieResult<number, IAutoMovieError, number | null>;

  /**
   * Replace one existing registered `"part-model"` declaration by id.
   *
   * Unknown ids fail without modifying previously accepted declarations.
   */
  update(
    model: IAutoMoviePartModel,
  ): IAutoMovieResult<number, IAutoMovieError, number | null>;

  /**
   * Prepare a pose reader pinned to the current revision for the named `"part-model"`.
   *
   * Returns `null` on failure without leaking live handles.
   */
  prepare(
    id: string,
    request: IAutoMoviePartPoseRequest,
  ): IAutoMovieResult<IAutoMoviePartReader, IAutoMovieError, null>;

  /**
   * Compile and prepare a fixed-root playback handle over registered part models.
   *
   * Returns `null` on failure without leaking live handles.
   */
  stage(
    input: IAutoMoviePartPerformance,
  ): IAutoMovieResult<IAutoMoviePartPlay, IAutoMovieError, null>;

  /**
   * Produce the resolved display model for the named `"part-model"` honoring declared
   * detail intent and visual replacements.
   *
   * Failure carries a usable partial model when available, or `null` when no appearance
   * can be constructed.
   */
  appearance(
    id: string,
  ): IAutoMovieResult<IAutoMovieModel, IAutoMovieError, IAutoMovieModel | null>;
}
